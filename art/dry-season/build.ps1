# Windows PowerShell 5.1, stock .NET Framework. Run once in a fresh process.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$repo = Split-Path -Parent $root
$map = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $repo 'public/assets/maps/level-01.json') | ConvertFrom-Json
$ground = ($map.layers | Where-Object name -eq 'ground').data
$walls = ($map.layers | Where-Object name -eq 'walls').data
$objects = ($map.layers | Where-Object name -eq 'objects').objects
$first = $map.tilesets[0].firstgid
if ($map.width -ne 20 -or $map.height -ne 15 -or $map.tilewidth -ne 32 -or $map.tileheight -ne 32) {
    throw 'Expected the Switchback grid, 20 by 15 at 32 px'
}
Add-Type -AssemblyName System.Drawing
Add-Type -Path (Get-ChildItem -LiteralPath $PSScriptRoot -Filter '*.cs').FullName -ReferencedAssemblies System.Drawing
[DrySeason]::Build($root)
foreach ($item in $objects) {
    $dir = ($item.properties | Where-Object name -eq 'facing').value
    $axis = ($item.properties | Where-Object name -eq 'axis').value
    if (!$dir) {
        $dir = if ($item.type -eq 'turret') { 'left' } elseif ($axis -eq 'vertical') { 'down' } else { 'right' }
    }
    $k = [int]($item.y / 32) * $map.width + [int]($item.x / 32)
    $vertical = ($k -ge $map.width -and $k + $map.width -lt $walls.Count -and $walls[$k-$map.width] -and $walls[$k+$map.width])
    [DrySeason]::Place($item.type, $item.x, $item.y, $dir, $vertical)
}
[DrySeason]::Maps($map.width, $map.height, $first, $ground, $walls)
[DrySeason]::Review()
[DrySeason]::Check()
