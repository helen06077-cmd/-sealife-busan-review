// 어데GO 영상 테마 — 출처: .claude/skills/brand-visual/SKILL.md (2026-12-10 팀 확정)
// 아래 4색 밖의 색(흰색·검정 포함), 그라데이션, 투명도로 만든 중간색은 쓰지 않는다.

export const colors = {
  primary: '#3FB8AF', // 주색 · 바다 민트 — 로고 도형·버튼·띠·면에만. 글자색 금지(크림 바탕 대비 2.24:1)
  sub: '#ACDBE6', // 보조색 · 바다
  background: '#FBF6E6', // 배경색 · 크림
  accent: '#F4876F', // 강조색 · 노을 산호 — primary와 맞붙이지 말고 크림 여백·선을 둔다(1.02:1)
  text: '#5A4232', // 글자색 후보 · 진갈색 [확인 필요] — 팀이 아직 정하지 않음
} as const;

export const fonts = {
  title: "'Cafe24 Ssurround', sans-serif", // 제목
  body: "'Pretendard', sans-serif", // 본문 (400 · 700)
  bubble: "'Cafe24 Ssurround Air', sans-serif", // 말풍선
} as const;

// 쇼츠 자막용 한글 글꼴 묶음 (Pretendard가 없으면 Noto Sans KR → 맑은 고딕 순으로 씀)
export const subtitleFont = "'Pretendard', 'Noto Sans KR', 'Malgun Gothic', sans-serif";

// 자막 뒤 어두운 막: 진갈색 글자 후보 #5A4232를 반투명으로 씀
// [확인 필요] 브랜드 규칙은 투명도로 만든 중간색을 금지하지만, 쇼츠 부탁문이 scrim을 요구해 예외로 씀
export const scrim = {
  color: '90, 66, 50', // #5A4232
  full: 0.55, // 화면 전체
  panel: 0.82, // 자막 상자
} as const;

// 세로 쇼츠 Safe Zone (1080x1920 기준 px)
export const safe = {
  top: Math.round(1920 * 0.15), // 288
  bottom: Math.round(1920 * 0.22), // 422
  right: Math.round(1080 * 0.18), // 194
  left: 64,
} as const;

export const fontWeights = {
  regular: 400,
  bold: 700,
} as const;

// 9:16 숏폼 비율은 브랜드 규칙상 [확인 필요] — 이 테스트는 요청대로 1080x1920으로 둔다.
export const video = {
  width: 1080,
  height: 1920,
  fps: 30,
  durationInFrames: 300, // 10초
} as const;
