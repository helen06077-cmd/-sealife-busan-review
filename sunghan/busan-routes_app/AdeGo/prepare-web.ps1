# 어데GO 앱에 넣을 화면 만들기: busan-routes_초안_v37.html → Resources\Raw\index.html
# v37을 새로 만들 때마다(좌표·버스 선 반영 등) 한 번 다시 실행한 뒤 앱을 빌드한다.
#
#   cd C:\SungHan\-sealife-busan-review\sunghan\busan-routes_app\AdeGo
#   powershell -ExecutionPolicy Bypass -File .\prepare-web.ps1
#   powershell -ExecutionPolicy Bypass -File .\prepare-web.ps1 -KeepBlogPhotos   # 내 아이폰 시험용만
#
# 하는 일
#  1) 네이버 블로그 사진(BLOG_OF, 약 14MB)을 뺀다. v26부터 '내 PC에서만 보는 시안용 · 공유·GitHub·발표 금지'로 넣은 사진이라,
#     앱으로 묶어 남의 폰에 깔리면 공유가 된다. 사진이 빠진 곳은 원래처럼 공공 사진·그림으로 보인다.
#     -KeepBlogPhotos 는 내 기기에만 설치해 볼 때만 쓴다(TestFlight·App Store에 올리는 빌드에는 쓰지 않는다).
#  2) 앱 안에서 새 창이 안 열리는 문제: 바깥 링크(카카오맵·블로그·기록장 등)를 페이지 이동으로 바꿔
#     C#(MainPage.OnNavigating)이 휴대폰 브라우저·지도 앱으로 넘기게 하는 작은 스크립트를 넣는다.
param(
  [string]$Html = (Join-Path $env:USERPROFILE "Downloads\busan-routes_초안_v37.html"),
  [switch]$KeepBlogPhotos
)
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
if (-not (Test-Path -LiteralPath $Html)) { throw "v37 파일이 없어요: $Html" }
$out = Join-Path $PSScriptRoot "Resources\Raw\index.html"
New-Item -ItemType Directory -Force (Split-Path $out) | Out-Null

$lines = [IO.File]::ReadAllLines($Html, $utf8)
$kept = New-Object System.Collections.Generic.List[string]
$blogMain = 0; $blogMore = 0
foreach ($ln in $lines) {
  if (-not $KeepBlogPhotos) {
    if ($ln.StartsWith('window.BLOG_OF={')) { $kept.Add('window.BLOG_OF={}; /* 앱 빌드: 블로그 사진은 공유 금지라 뺌(prepare-web.ps1) */'); $blogMain++; continue }
    if ($ln.StartsWith('Object.assign(window.BLOG_OF,')) { $blogMore++; continue }
  }
  $kept.Add($ln)
}
if (-not $KeepBlogPhotos -and $blogMain -ne 1) { throw "블로그 사진 줄을 못 찾았어요(찾은 수 $blogMain). v37 구조가 바뀌었는지 확인해 주세요." }

$bridge = @'
<script id="adego-app">/* 어데GO 앱(WebView) 전용 */
window.ADEGO_APP=1;
document.addEventListener("click",function(e){
  var a=e.target&&e.target.closest?e.target.closest("a[href]"):null; if(!a) return;
  var h=a.getAttribute("href")||"";
  if(/^(https?:|kakaomap:|nmap:|tel:|mailto:|sms:)/i.test(h)&&!/^https?:\/\/appdir\//i.test(h)){ e.preventDefault(); location.href=a.href; }
},true);
window.open=function(u){ if(u) location.href=u; return null; };
</script>
'@
$s = [string]::Join("`n", $kept)
$i = $s.IndexOf('<head>')
if ($i -lt 0) { throw '<head> 를 못 찾았어요' }
$s = $s.Substring(0, $i + 6) + "`n" + $bridge + $s.Substring($i + 6)
[IO.File]::WriteAllText($out, $s, $utf8)

$mb = [Math]::Round((Get-Item -LiteralPath $out).Length / 1MB, 1)
Write-Host "만들었어요: $out ($mb MB)"
if ($KeepBlogPhotos) { Write-Host "블로그 사진 그대로 둠 — 내 기기 시험용으로만 쓰세요" }
else { Write-Host "블로그 사진 뺌: 본 표 $blogMain 줄 + 덧붙인 표 $blogMore 줄" }
