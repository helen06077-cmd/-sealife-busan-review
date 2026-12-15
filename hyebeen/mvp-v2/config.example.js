/* 어데GO 기록장 · Supabase 설정 틀
   1) 이 파일을 같은 폴더에 config.js로 복사한다.
   2) Supabase 대시보드 → Project Settings → API에서 Project URL과
      Publishable(또는 anon) 키만 넣는다.
   - service_role(Secret) 키는 절대 넣지 않는다.
   - config.js는 .gitignore로 GitHub에 올리지 않는다. 값이 자리 표시 그대로면 미리보기(이 브라우저 저장)로 동작한다. */
window.ADEGO_DB = {
  url: "👉 여기에 Project URL (예: https://xxxx.supabase.co)",
  key: "👉 여기에 Publishable 키(sb_publishable_…) 또는 anon 키"
};
