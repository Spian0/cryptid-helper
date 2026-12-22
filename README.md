# 크립티드 도우미

보드게임 크립티드용 비공식 세팅 도우미. 빌드 과정이 없는 정적 사이트입니다.

- `index.html`, `app.js`: 게임 만들기, QR 초대, 내 단서
- `engine.js`: 맵과 단서 생성, 판정
- `art.js`: 맵 그림과 QR
- `icons.html`: 아이콘 설명 / `box.html`: 상자에 넣을 QR
- `api/ping.js`, `vercel.json`: 하루 한 번 Supabase 자동 접속

로컬 실행: `npx serve .`

QR 라이브러리: qrcode-generator (MIT, Kazuhiko Arase)
