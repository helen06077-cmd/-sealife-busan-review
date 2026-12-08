namespace AdeGo;

public partial class MainPage : ContentPage
{
	public MainPage()
	{
		InitializeComponent();
	}

	/// <summary>
	/// 앱 안의 화면(index.html)만 WebView에서 열고, 카카오맵·네이버 지도·구글 지도·블로그·기록장 같은 바깥 링크는
	/// 휴대폰 기본 브라우저(또는 지도 앱)로 넘긴다. prepare-web.ps1 이 넣은 스크립트가 새 창 링크(target=_blank)도
	/// 이 페이지 이동으로 바꿔 주기 때문에 여기서 한 번에 걸러진다.
	/// </summary>
	async void OnNavigating(object? sender, WebNavigatingEventArgs e)
	{
		if (IsInsideApp(e.Url)) return;
		e.Cancel = true;
		try
		{
			if (Uri.TryCreate(e.Url, UriKind.Absolute, out var uri))
				await Launcher.Default.OpenAsync(uri);
		}
		catch
		{
			// 열 수 있는 앱이 없는 주소(예: 설치 안 된 지도 앱 주소)는 조용히 무시한다
		}
	}

	void OnNavigated(object? sender, WebNavigatedEventArgs e)
	{
		if (IsInsideApp(e.Url)) Loading.IsVisible = false;
	}

	/// <summary>앱 안에 들어 있는 화면인가: iOS는 file://, Windows는 https://appdir/ 로 열린다</summary>
	static bool IsInsideApp(string url)
	{
		if (string.IsNullOrEmpty(url) || url.StartsWith("about:", StringComparison.OrdinalIgnoreCase)) return true;
		if (!Uri.TryCreate(url, UriKind.Absolute, out var uri)) return true;
		if (uri.IsFile) return true;
		return uri.Host.Equals("appdir", StringComparison.OrdinalIgnoreCase)
			|| uri.Host is "0.0.0.0" or "0.0.0.1" or "localhost";
	}
}
