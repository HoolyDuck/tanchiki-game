#!/usr/bin/env node
// Identity guard: only the account in identity-guard.json may commit to or
// push this repository. Every other identity is rejected (allowlist).
//
// Modes:
//   pre-commit           git hook: checks author and committer identity
//   pre-push <name> <url> git hook: checks remote, credential user, and every pushed commit
//   claude               Claude Code PreToolUse hook: blocks risky git/gh commands
//   install              points git at .githooks and pins the repo identity
//   check                prints the current identity status

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(join(root, 'identity-guard.json'), 'utf8'));
const allowedEmails = cfg.allowedEmails.map((e) => e.toLowerCase());
const user = cfg.githubUser.toLowerCase();

function git(...args) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function fail(msg) {
  process.stderr.write(`\n[identity-guard] BLOCKED: ${msg}\n` +
    `Only the personal account ${cfg.githubUser} (${cfg.allowedEmails.join(', ')}) may work on this repo.\n\n`);
  process.exit(process.argv[2] === 'claude' ? 2 : 1);
}

function emailOf(ident) {
  const m = /<([^>]*)>/.exec(ident);
  return m ? m[1].toLowerCase() : '';
}

function checkEmail(email, what) {
  if (!allowedEmails.includes(email.toLowerCase())) fail(`${what} email "${email || '(none)'}" is not allowed.`);
}

function checkCommitIdentity() {
  checkEmail(emailOf(git('var', 'GIT_AUTHOR_IDENT')), 'Author');
  checkEmail(emailOf(git('var', 'GIT_COMMITTER_IDENT')), 'Committer');
}

function checkRemoteUrl(url, label) {
  const ownerRepo = /github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?\/?$/i.exec(url.replace(/\/\/[^@/]+@/, '//'));
  if (!ownerRepo || ownerRepo[1].toLowerCase() !== cfg.repo.toLowerCase()) fail(`${label} "${url}" is not ${cfg.repo}.`);
  const urlUser = /\/\/([^@/:]+)(?::[^@]*)?@/.exec(url)?.[1];
  if (urlUser && urlUser.toLowerCase() !== user) fail(`${label} signs in as "${urlUser}", not ${cfg.githubUser}.`);
}

function checkCredentialUser() {
  const credUser = git('config', '--get', 'credential.https://github.com.username') || git('config', '--get', 'credential.username');
  if (credUser.toLowerCase() !== user) fail(`credential username is "${credUser || '(unset)'}", expected ${cfg.githubUser}. Run: npm run guard:install`);
  for (const v of ['GH_TOKEN', 'GITHUB_TOKEN']) {
    if (process.env[v]) fail(`${v} is set in the environment; it could belong to another account. Unset it first.`);
  }
}

function prePush(remoteUrl) {
  checkRemoteUrl(remoteUrl, 'Push URL');
  checkCredentialUser();
  checkCommitIdentity();
  const input = readFileSync(0, 'utf8');
  const zero = /^0+$/;
  for (const line of input.split('\n')) {
    const [, localSha, , remoteSha] = line.trim().split(/\s+/);
    if (!localSha || zero.test(localSha)) continue;
    const range = remoteSha && !zero.test(remoteSha) ? [`${remoteSha}..${localSha}`] : [localSha, '--not', '--remotes'];
    const out = git('log', '--format=%H %ae %ce', ...range);
    for (const row of out.split('\n').filter(Boolean)) {
      const [sha, ae, ce] = row.split(' ');
      if (!allowedEmails.includes(ae.toLowerCase()) || !allowedEmails.includes(ce.toLowerCase())) {
        fail(`commit ${sha.slice(0, 8)} has author ${ae} / committer ${ce}.`);
      }
    }
  }
}

function ghLogin() {
  try {
    return execFileSync('gh', ['api', 'user', '--jq', '.login'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function claudeHook() {
  let payload = {};
  try { payload = JSON.parse(readFileSync(0, 'utf8')); } catch { /* not JSON: allow */ }
  const cmd = String(payload?.tool_input?.command ?? '');
  if (!/\b(git|gh)(\.exe)?\b/i.test(cmd)) process.exit(0);

  const forbidden = [
    [/--no-verify\b|\s-n\s.*\bcommit\b|\bcommit\b.*\s-n\b/i, 'skipping git hooks (--no-verify) is not allowed'],
    [/\s-c\s+(user\.|credential|core\.hookspath|remote\.)/i, 'overriding identity, credentials or hooks with -c is not allowed'],
    [/--author\b/i, 'setting a different author is not allowed'],
    [/\bGIT_(AUTHOR|COMMITTER)_(NAME|EMAIL)\b|\bGIT_CONFIG_(GLOBAL|SYSTEM|COUNT|PARAMETERS)\b|\bGH_TOKEN\b|\bGITHUB_TOKEN\b/i, 'overriding identity or tokens through environment variables is not allowed'],
    [/\bgit\s+remote\s+(add|set-url|rename)\b/i, 'changing remotes is not allowed (edit by hand if really needed)'],
    [/\bgit\s+config\b(?![^;&|\n]*(--get|--list|-l\b|--show))[^;&|\n]*\b(user\.(name|email)|credential|core\.hookspath|remote\.|url\.|includeif|include\.path)/i, 'changing identity, credential, hook or remote config is not allowed'],
    [/\bgh\s+auth\s+(login|switch|token)\b/i, 'switching GitHub accounts is not allowed'],
  ];
  for (const [re, why] of forbidden) if (re.test(cmd)) fail(why + '.');

  if (/\bgit\b[^;&|\n]*\b(commit|push|merge|rebase|cherry-pick|tag|am|revert)\b/i.test(cmd)) {
    checkCommitIdentity();
    checkRemoteUrl(git('remote', 'get-url', '--push', 'origin'), 'origin push URL');
    checkCredentialUser();
  }
  if (/\bgh\b/i.test(cmd)) {
    const login = ghLogin();
    if (login !== null && login.toLowerCase() !== user) fail(`gh is signed in as "${login}", not ${cfg.githubUser}.`);
  }
  process.exit(0);
}

function install() {
  if (!git('rev-parse', '--git-dir')) return; // not a git checkout (e.g. npm install from a tarball)
  const set = (k, v) => execFileSync('git', ['config', '--local', k, v], { cwd: root });
  set('core.hooksPath', '.githooks');
  set('user.name', cfg.githubUser);
  set('user.email', cfg.allowedEmails[0]);
  set('credential.https://github.com.username', cfg.githubUser);
  set('remote.origin.pushurl', `https://${cfg.githubUser}@github.com/${cfg.repo}.git`);
  console.log('[identity-guard] hooks enabled and repo pinned to ' + cfg.githubUser);
}

const mode = process.argv[2];
if (mode === 'pre-commit') checkCommitIdentity();
else if (mode === 'pre-push') prePush(process.argv[4] ?? '');
else if (mode === 'claude') claudeHook();
else if (mode === 'install') install();
else if (mode === 'check') {
  checkCommitIdentity();
  checkRemoteUrl(git('remote', 'get-url', '--push', 'origin'), 'origin push URL');
  checkCredentialUser();
  console.log('[identity-guard] OK: identity is ' + cfg.githubUser);
} else {
  console.error('usage: identity-guard.mjs pre-commit|pre-push|claude|install|check');
  process.exit(1);
}
