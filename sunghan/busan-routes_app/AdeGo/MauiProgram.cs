using Microsoft.Extensions.Logging;
using Microsoft.Maui.Handlers;

namespace AdeGo;

public static class MauiProgram
{
	public static MauiApp CreateMauiApp()
	{
		var builder = MauiApp.CreateBuilder();
		builder
			.UseMauiApp<App>()
			.ConfigureFonts(fonts =>
			{
				// 로딩 글자용 (웹 화면 글꼴은 HTML 안에 들어 있음)
				fonts.AddFont("OpenSans-Regular.ttf", "OpenSansRegular");
				fonts.AddFont("OpenSans-Semibold.ttf", "OpenSansSemibold");
			});

#if IOS
		// iOS WKWebView 다듬기
		WebViewHandler.Mapper.AppendToMapping("AdeGo", (handler, view) =>
		{
			var wk = handler.PlatformView;
			// 웹 화면이 노치·홈 막대 아래까지 깔리고, 여백은 HTML의 env(safe-area-inset-*)가 맞춘다
			wk.ScrollView.ContentInsetAdjustmentBehavior = UIKit.UIScrollViewContentInsetAdjustmentBehavior.Never;
			// 위아래로 당길 때 튕기는 회색 바탕 대신 앱 바탕색
			wk.Opaque = false;
			wk.BackgroundColor = UIKit.UIColor.FromRGB(0xF2, 0xF9, 0xFF);
			// 왼쪽 가장자리를 밀어 뒤로 가기(앱 안에서는 쪽 이동이 없어 끔)
			wk.AllowsBackForwardNavigationGestures = false;
#if DEBUG
			// 맥 Safari > 개발자용 메뉴에서 이 화면을 검사할 수 있게 (iOS 16.4+)
			if (OperatingSystem.IsIOSVersionAtLeast(16, 4)) wk.Inspectable = true;
#endif
		});
#endif

#if DEBUG
		builder.Logging.AddDebug();
#endif
		return builder.Build();
	}
}
