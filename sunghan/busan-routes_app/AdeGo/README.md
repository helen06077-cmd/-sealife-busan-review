# 어데GO iOS 앱 (C# · .NET MAUI · Visual Studio Insiders)

`busan-routes_초안_v37.html`을 앱 안에 넣고 WebView(iOS는 WKWebView)로 띄우는 앱입니다. 화면·기능은 v37과 같고, C#은 앱 껍데기를 맡습니다.
C#이 맡는 것: 바깥 링크를 Safari·지도 앱으로 넘기기, 노치·홈 막대 처리, 위치 권한 문구, 로딩 화면.

## 폴더
| 파일 | 하는 일 |
|---|---|
| `AdeGo.csproj` | iOS(`net11.0-ios`) + PC 미리보기(`net11.0-windows`) |
| `MainPage.xaml(.cs)` | 화면 전체 WebView, 바깥 링크 → `Launcher.OpenAsync` |
| `MauiProgram.cs` | iOS WKWebView 설정(안전 영역, 바탕색, 디버그 때 Safari 검사 허용) |
| `Platforms/iOS/Info.plist` | 위치 권한 문구, 밝은 테마 고정, 세로 화면 |
| `prepare-web.ps1` | v37 → `Resources/Raw/index.html` (블로그 사진 빼고, 링크 처리 스크립트 넣음) |

## 순서
1. v37이 바뀔 때마다 화면 파일을 다시 만듭니다.
   ```
   cd C:\SungHan\-sealife-busan-review\sunghan\busan-routes_app\AdeGo
   powershell -ExecutionPolicy Bypass -File .\prepare-web.ps1
   ```
2. Visual Studio Insiders에서 `AdeGo.csproj`를 엽니다.
3. PC에서 먼저 보기: 위쪽 대상을 **Windows Machine**으로 두고 ▶ 실행합니다.
4. 아이폰에 올리기(둘 중 하나)
   - **Mac이 있을 때(권장):** Mac에 Xcode를 설치하고 원격 로그인을 켭니다. VS의 *도구 > iOS > Pair to Mac*으로 연결한 뒤, 대상을 iOS 시뮬레이터나 연결한 아이폰으로 골라 실행합니다.
   - **Mac이 없을 때:** 아이폰을 USB로 PC에 연결하고 *Hot Restart*로 실행합니다. iTunes와 **유료 Apple Developer Program 계정**이 필요하고(무료 Apple ID로는 안 되는 것으로 앎 [확인 필요]), Debug 빌드로 시험할 때만 쓸 수 있습니다.
5. `AdeGo.csproj`의 `ApplicationId`(`com.greenroutebusan.adego`)를 내 Apple 개발자 계정에 등록한 번들 ID로 바꿉니다.
   - 무료 Apple ID: 내 폰에 7일간만 설치됩니다.
   - TestFlight·App Store 배포: 유료 Apple Developer Program에 가입해야 하고, 배포 빌드는 Mac에서 서명합니다.

## 지킬 것
- 블로그 사진(BLOG_OF)은 "내 PC에서만 보는 시안용 · 공유·GitHub·발표 금지"입니다. `prepare-web.ps1`은 기본으로 이 사진을 뺍니다(33MB → 약 18MB).
  `-KeepBlogPhotos`는 내 아이폰에서만 시험할 때만 쓰고, TestFlight·App Store 빌드에는 쓰지 않습니다.
- 앱을 남에게 나눠 주면 v37에 들어 있는 OSM 파생 자료(정류장·출구·길)도 함께 공개됩니다. ODbL 표시(앱 화면 아래 ⓒ OpenStreetMap)를 지우지 않습니다. 파생 DB 판단은 `research/2026-11-19-data-license.md`를 보세요. [확인 필요]
- 일본어·중국어 제목 글꼴과 지도 타일, 길 받아 오기는 인터넷이 있어야 합니다. 한글 글꼴은 앱 안에 들어 있습니다.

## 확인한 것 (2026-11-27)
- `prepare-web.ps1` 결과물(블로그 사진 뺀 화면)로 기존 기능 테스트 58개 모두 통과
- Windows 빌드·실행: 지도, 경로, 위치 권한 창까지 확인
- iOS: C# 컴파일(AdeGo.dll)까지 확인. 설치 파일(.app)과 실제 아이폰 화면은 Mac 또는 Hot Restart로 확인해야 합니다. [확인 필요]
