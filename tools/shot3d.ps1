$ErrorActionPreference = 'Continue'
$ws = 'C:\DSH Game'
$dir = Join-Path $env:TEMP 'dsh3dshot'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Copy-Item (Join-Path $ws 'index.v24.html') (Join-Path $dir 'v24.html') -Force
Copy-Item (Join-Path $ws 'index.v23.html') (Join-Path $dir 'v23.html') -Force

$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$base = 'file:///' + ($dir -replace '\\', '/')

$jobs = @(
    @{ out = 'v24_w3.png';  url = "$base/v24.html`?auto=1&wave=3&ff=300" },
    @{ out = 'v24_w10.png'; url = "$base/v24.html`?auto=1&wave=10&ff=420" },
    @{ out = 'v24_w1.png';  url = "$base/v24.html`?auto=1&wave=1&ff=120" },
    @{ out = 'v23_w3.png';  url = "$base/v23.html`?auto=1&wave=3&ff=300" }
)

foreach ($j in $jobs) {
    $png = Join-Path $dir $j.out
    if (Test-Path $png) { Remove-Item $png -Force }
    $args = @('--headless=new','--disable-gpu','--hide-scrollbars',
              '--window-size=1280,720','--virtual-time-budget=6000',
              "--screenshot=$png", $j.url)
    & $chrome @args 2>$null | Out-Null
}
(Get-ChildItem (Join-Path $dir "*.png")) | Select-Object Name, Length | Format-Table -AutoSize

