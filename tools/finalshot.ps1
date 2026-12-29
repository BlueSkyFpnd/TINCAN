$ErrorActionPreference = 'Continue'
$ws = 'C:\DSH Game'
$dir = Join-Path $env:TEMP 'finalshot'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Copy-Item (Join-Path $ws 'index.v24.html') (Join-Path $dir 'v24.html') -Force
Copy-Item (Join-Path $ws 'index.v23.html') (Join-Path $dir 'v23.html') -Force

$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$base = 'file:///' + ($dir -replace '\\', '/')
$stamp = [DateTime]::Now.Ticks

$jobs = @(
    @{ out = 'v24_w7.png';  file = 'v24.html'; q = 'auto=1&wave=7&ff=200' },
    @{ out = 'v24_w10.png'; file = 'v24.html'; q = 'auto=1&wave=10&ff=260' },
    @{ out = 'v24_w3.png';  file = 'v24.html'; q = 'auto=1&wave=3&ff=140' },
    @{ out = 'v23_w7.png';  file = 'v23.html'; q = 'auto=1&wave=7&ff=200' }
)

foreach ($j in $jobs) {
    $png = Join-Path $dir $j.out
    if (Test-Path $png) { Remove-Item $png -Force }
    & $chrome --headless=new --disable-gpu --hide-scrollbars --window-size=1280,720 `
      --virtual-time-budget=6000 --screenshot="$png" "$base/$($j.file)?$($j.q)&_=$stamp" 2>$null | Out-Null
}

New-Item -ItemType Directory -Force -Path (Join-Path $ws 'shots') | Out-Null
Copy-Item (Join-Path $dir 'v24_w7.png')  (Join-Path $ws 'shots/cmp_v24_w7.png')  -Force
Copy-Item (Join-Path $dir 'v24_w10.png') (Join-Path $ws 'shots/cmp_v24_w10.png') -Force
Copy-Item (Join-Path $dir 'v24_w3.png')  (Join-Path $ws 'shots/cmp_v24_w3.png')  -Force
Copy-Item (Join-Path $dir 'v23_w7.png')  (Join-Path $ws 'shots/cmp_v23_w7.png')  -Force
Get-ChildItem (Join-Path $ws 'shots/cmp_v2*.png') | Select-Object Name, Length | Format-Table -AutoSize
