/* 어데GO 기록장 DB 설정 · 이 파일을 복사해 같은 폴더에 config.js로 저장하고 두 값을 채운다.
   config.js는 git에 올리지 않는다(.gitignore). 배포할 때는 배포 폴더(mvp-v2/)에 따로 넣는다.
   url: Supabase 대시보드 Project Settings → Data API의 Project URL
   key: Project Settings → API Keys의 Publishable key(sb_publishable_…) 또는 anon key
   secret(sb_secret_…) · service_role 키는 절대 넣지 않는다. 넣으면 기록장이 연결을 끊고 build.py가 멈춘다. */
window.ADG_DB={url:"",key:""};
