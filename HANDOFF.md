# HANDOFF

## 2026-12-01 저녁 (Aside) - main 병합, Vercel 배포

- 한 일:
  - Codex 리뷰 2건 반영 후 PR #1 main 병합 (확인 필요한 사람이 있으면 '몇 년부터 가능' 단정 안 함, 책 바꿀 때 표기 정리 결과 초기화). 테스트 46/46
  - Vercel 배포: https://elt-copyright.vercel.app/ (팀 prompt-improvement-DM-PAT, 프리셋 Other). main에 올리면 자동 배포
  - `vercel.json`: 검색 차단(X-Robots-Tag noindex), 목록 파일 캐시. `.vercelignore`: HANDOFF·STATUS·ROADMAP·records·scripts 배포 제외
- 주의할 점: Vercel이 프로젝트 만들 때 이메일 본인 확인 코드를 요구함. 2단계 인증 설정 안내는 "하루 뒤 알림"으로 닫아 둠(사용자가 직접 설정 권장)
- 지금 가지: main (기능 가지 `feat/gutenberg-checker-20261201`는 남겨 둠)
- 열린 PR: 없음

## 2026-12-01 오후 (Aside) - v0.1 Gutenberg 판단 앱

- 한 일:
  - `app/`: Gutenberg 저작권 판단기 v0.1 (정적 웹앱, 서버 불필요). 도서 검색, 사람별·나라별 판정, 가공 방식별 체크리스트, PG 표기 정리 도구, 판단 기록 Markdown 내보내기
  - `app/data/pg-catalog.json.gz`: PG 공식 목록(2026-12-01, Text 78,518권)을 압축한 것. `scripts/build-catalog.js`로 다시 만들 수 있음
  - `app/tests.html`: 판정 규칙 테스트 46개 (모두 통과)
  - `ROADMAP.md`, `docs/05-gutenberg-guide.md`, `docs/06-country-terms.md`, `records/README.md`, 루트 `index.html`(app으로 이동)
- 남은 일: STATUS.md의 "다음 할 일 후보"
- 주의할 점:
  - 이 PC는 gh가 막혀 GitHub 웹 업로드로 올림
  - 이 환경의 브라우저는 로컬 서버에 접속하지 못해 `file://`로 열고 "목록 파일 직접 열기"로 테스트함. 웹 서버로 열면 목록을 자동으로 읽음
  - 작업 당시 gutenberg.org는 점검 중(503), Gutendex API는 응답 없음. 목록은 미러 `gutenberg.pglaf.org`에서 받음. 앱의 미국 저작권 자동 확인은 Gutendex가 살아나야 동작(실패 시 수동 선택)
  - 판정은 일반 기준의 1차 판단. 법률 자문 아님
- 지금 가지: `feat/gutenberg-checker-20261201`
- 열린 PR: v0.1 Gutenberg 판단 앱 (병합 전 사용자 확인 필요)

## 2026-12-01 (Aside)

- 한 일: 레포 생성. 저작권 만료 책 출판, 한국 ISBN·납본, 아마존 KDP 공공 영역 규칙, 커넥트에듀 적용 제안, 출처 모음 문서 작성.
- 지금 가지: main
