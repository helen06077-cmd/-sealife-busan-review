# 여행 기록장(커뮤니티) 서버 연결 · busan-routes_초안_v51

v51의 `📒 내 여행 기록` 창 안에 **🌏 여행 기록장** 탭이 있습니다. 다른 사람이 올린 여행 경로를 보고 `이 길로 가져오기`로 그대로 불러옵니다.
글은 Firebase Firestore의 `tripPosts` 모음에 모입니다. **아래 연결을 하기 전에는 '미리보기'라서 올린 글이 그 브라우저에만 보입니다.**

## 올라가는 것 / 안 올라가는 것

| 올라감 | 안 올라감 |
|---|---|
| 별명(선택, 20자) · 한 줄 소감(80자) · 기록 코드(구·일수·동행·달·장소 이름과 시각) · 구 목록 · 올린 시각 | 사진 · 내 위치 기록 · 연락처 · 로그인 정보 |

## 연결 순서 (한 번만)

1. https://console.firebase.google.com 에서 프로젝트를 만듭니다 (Google 애널리틱스는 꺼도 됩니다).
2. 왼쪽 메뉴 **Firestore Database → 데이터베이스 만들기** → 위치 `asia-northeast3 (서울)` → **프로덕션 모드**.
3. **규칙** 탭에 아래 규칙을 붙여 넣고 **게시**합니다.
4. 프로젝트 설정(톱니바퀴) → **내 앱 → 웹 앱(</>) 추가** → 나오는 `firebaseConfig`에서 `projectId`와 `apiKey` 두 값을 복사합니다.
5. v51 파일에서 `const BOARD={projectId:"",apiKey:""};`를 찾아 두 값을 넣습니다. (웹용 apiKey는 공개돼도 되는 값입니다. 막는 일은 아래 규칙이 합니다.)

## Firestore 보안 규칙

누구나 읽고 새 글을 쓸 수 있지만, 고치기·지우기는 막습니다. 글 모양이 틀리면 거절합니다.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /tripPosts/{id} {
      allow read: if true;
      allow create: if request.resource.data.keys().hasOnly(['nick','title','code','route','at'])
        && request.resource.data.nick is string && request.resource.data.nick.size() <= 20
        && request.resource.data.title is string && request.resource.data.title.size() > 0 && request.resource.data.title.size() <= 80
        && request.resource.data.code is string && request.resource.data.code.size() < 20000 && request.resource.data.code.matches('AGO1:[A-Za-z0-9_-]+')
        && request.resource.data.route is string && request.resource.data.route.size() <= 200
        && request.resource.data.at is timestamp
        && request.resource.data.at > request.time - duration.value(5, 'm')
        && request.resource.data.at < request.time + duration.value(5, 'm');
      allow update, delete: if false;
    }
  }
}
```

## 운영 메모

- 나쁜 글 지우기: Firebase 콘솔 → Firestore → `tripPosts`에서 그 문서를 지웁니다. 글쓴이는 직접 못 지웁니다(로그인이 없어서).
- 화면에는 최근 60개만 보입니다. 구 고르기로 그 구가 들어간 길만 걸러 봅니다.
- 무료 요금제(Spark) 한도: 하루 읽기 5만 · 쓰기 2만 건 [확인 필요 — Firebase 요금 페이지 기준으로 다시 확인].

## v51 · 여행 기록장 페이지 (`board/index.html`, 미리보기)

앱의 `📒 내 여행 기록` 버튼은 이제 팝업 대신 이 페이지를 **새 창**으로 엽니다. 블로그처럼 글을 씁니다.

| 기능 | 내용 |
|---|---|
| 글 목록 | 전체 글 · 내 글 · 스크랩 · 내 여행 탭, 구·검색·최신/좋아요 순 |
| 글쓰기 | 제목 · 표지 사진 · 테마 색 4가지 · 소제목/굵게/글자색/형광펜/인용/목록/구분선 · 사진 넣기 · 스티커 · 임시 저장 |
| 여행 길 붙이기 | 앱에서 지금 짜는 일정(`busanTripCurrent`)이나 내 여행 기록(`busanTripLog`) 중에서 골라 수직선 카드로 |
| 글 보기 | 좋아요 · 스크랩(앱과 같은 `busanTripScrap`) · 링크 복사 · 댓글 · 내 글은 고치기/지우기 |
| 이 길로 일정 가져오기 | `busanTripImport`에 기록 코드를 넣고 기록장 창을 닫으면, 앱 창이 받아서 그 일정으로 바꿉니다 |

- 지금은 **미리보기**: 글·좋아요·댓글이 이 브라우저(`localStorage busanBlogDemo`)에만 저장됩니다. 브라우저 저장 공간(약 5MB)이 차면 사진을 줄이라고 알려 줍니다.
- 사진은 올리기 전에 브라우저에서 줄입니다(표지 1200px · 본문 900px, WebP).
- 글 HTML은 보여 주기 전에 허용한 태그만 남깁니다(스크립트·iframe·이벤트 속성·외부 이미지 주소 제거).
- 앞 버전 기록장의 한 줄 소감 글(`busanTripBoardDemo`)은 처음 열 때 한 번 옮겨 옵니다.
- 서버 연결(Firebase: 글 Firestore · 로그인 Auth · 사진은 줄여서 Firestore)은 다음 단계입니다. [제안]
