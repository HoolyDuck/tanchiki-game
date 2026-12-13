# Run in a fresh Windows PowerShell process. Uses only .NET Framework assemblies.
$ErrorActionPreference = 'Stop'
$out = Split-Path $PSScriptRoot -Parent
$assets = Join-Path (Split-Path $out -Parent) 'public/assets'
$map = Get-Content -LiteralPath (Join-Path $assets 'maps/level-01.json') -Raw | ConvertFrom-Json
$ground = ($map.layers | Where-Object name -eq 'ground').data
$walls = ($map.layers | Where-Object name -eq 'walls').data
$objects = ($map.layers | Where-Object name -eq 'objects').objects
Add-Type -AssemblyName System.Drawing
Add-Type -Path (Join-Path $PSScriptRoot 'Foundry.cs') -ReferencedAssemblies System.Drawing
[Foundry]::Build($out)
foreach ($obj in $objects) {
    $dir = ($obj.properties | Where-Object name -eq 'facing').value
    if (!$dir) {
        $axis = ($obj.properties | Where-Object name -eq 'axis').value
        $dir = if ($obj.type -eq 'turret') {'left'} elseif ($axis -eq 'vertical') {'down'} else {'right'}
    }
    [Foundry]::Spawn($obj.type,$obj.x,$obj.y,$dir)
}
[Foundry]::Level($map.width,$map.height,$ground,$walls)
[Foundry]::Verify((Join-Path $assets 'sprites'))
