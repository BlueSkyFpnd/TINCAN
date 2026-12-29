param([string]$Query = 'auto=1&wave=7&ff=160', [string]$Out = 't.png')
$ErrorActionPreference = 'Continue'
$dir = Join-Path $env:TEMP 'dsh3dshot'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Copy-Item 'C:\DSH Game\index.v24.html' (Join-Path $dir 'v24.html') -Force
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$base = 'file:///' + ($dir -replace '\\', '/')
$stamp = [DateTime]::Now.Ticks
$png = Join-Path $dir $Out
if (Test-Path $png) { Remove-Item $png -Force }
& $chrome --headless=new --disable-gpu --hide-scrollbars --window-size=1280,720 `
  --virtual-time-budget=5000 --screenshot="$png" "$base/v24.html?$Query&_=$stamp" 2>$null | Out-Null
Get-Item $png | Select-Object Name, Length | Format-Table -AutoSize
