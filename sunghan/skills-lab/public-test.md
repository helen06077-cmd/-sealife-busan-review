## 1. 설치 전 판정

| 스킬 이름 | 판정 | 까닭 | 고칠 줄 |
|---|---|---|---|
| analyze | 넣지 않음 | 회사 데이터베이스가 있다는 전제라 우리 팀 자료와 맞지 않는다. | 없음 |
| validate-data | 고쳐서 통과 | 발표 전에 숫자와 근거를 검사하는 데 쓸 수 있지만 팀 규칙에 맞게 고쳐야 한다. | 382줄: 알아서 고치지 말고, 문제만 알리고 먼저 묻기<br>145줄: 분모를 함께 쓰고, 실측과 추정을 섞지 않았는지 보기<br>102줄: 결과 틀을 한국어로 바꾸고, 닉네임·후기 원본·인증키 확인 칸 넣기 |

## 2. 고친 줄

**validate-data** (설치한 이름: `validate-data-sunghan`)

- 382줄: "If the validation finds issues, fix them and re-validate" → "문제를 찾아도 알아서 고치지 않는다. 문제만 알리고, 고칠지는 지금 대화하는 사람에게 먼저 묻는다"
- 145줄: "Rate and percentage calculations use the right denominator. Denominators are non-zero." → "분모가 맞고 0이 아닌가? 숫자를 분모와 함께 썼나("8건 중 3건")? 비율로 일반화하지 않았나? 실측(관광지점 입장객)과 추정(통신·카드 결합, T map 검색건수)을 섞지 않았나?"
- 102줄: "Overall Assessment: [Ready to share | Share with caveats | Needs revision]" → "종합 판단: [공유해도 됨 | 주의할 점을 붙여 공유 | 고친 뒤 공유]" (결과 틀 전체를 한국어로 바꾸고 '공유 전 개인정보·인증키 확인' 칸을 더함)

## 3. 불러 본 결과

**validate-data-sunghan**

- 시킨 것: `/validate-data-sunghan 발표문(pitch/script.md)에 나온 숫자가 근거 자료와 맞는지 봐 줘` (2026-12-08, Claude가 읽기 전용으로 대신 불러 봄)
- 나온 것: 종합 판단은 "고친 뒤 공유". 문제 10건(높음 3 · 중간 5 · 낮음 2). 가장 큰 문제는 "명소 213곳 전체에서 고른다"는 말로, 점검 기록(`docs/project-audit.md`)에는 앱이 고르는 관광지가 78곳으로 적혀 있음. 결과는 한국어로 나왔고, 실측·추정 구분과 개인정보·인증키 확인 칸도 있었음. 고칠지 먼저 물었지만, 읽기 전용이라 수정 권한이 있을 때도 안 고치는지는 확인 못 함.
