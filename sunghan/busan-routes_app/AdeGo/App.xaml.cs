namespace AdeGo;

public partial class App : Application
{
	public App()
	{
		InitializeComponent();
		// 웹 화면이 항상 밝은 테마라서 앱도 밝게 고정 (다크 모드에서 상태 표시줄 글자가 안 보이는 것 방지)
		UserAppTheme = AppTheme.Light;
	}

	protected override Window CreateWindow(IActivationState? activationState)
		=> new Window(new MainPage()) { Title = "어데GO" };
}
