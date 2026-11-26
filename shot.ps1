param([string]$view="sw",[string]$out="renders\sw.png",[int]$w=1920,[int]$h=1080,[string]$extra="")
$edge="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$url="file:///"+((Get-Location).Path -replace '\\','/')+"/index.html#view=$view&ui=0$extra"
$o=(Join-Path (Get-Location).Path $out)
& $edge --headless=new --disable-gpu-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --hide-scrollbars --force-device-scale-factor=1 --window-size="$w,$h" --virtual-time-budget=25000 --screenshot="$o" $url 2>&1 | Out-Null
if(Test-Path $o){ "OK $o " + (Get-Item $o).Length } else { "FAILED" }
