# HANDOFF

## 2026-12-02 오후 늦게 (Aside) - PR #3 병합, 파이프라인 PR #6 병합

- 한 일: 파이프라인 PR #6 가지에 자동 테스트(`.github/workflows/test.yml`, Windows · Node 22·24)를 더해 전체를 돌림: 74개 가운데 73 통과, 실패 0, 건너뜀 1(옆에 이 레포가 있어야 도는 테스트, Aside PC에서는 통과 확인). 그 뒤 사용자 "네" 에 따라 이 레포 PR #3 과 파이프라인 PR #6 을 차례로 병합
- 남은 일: STATUS.md "다음 할 일 후보"
- 지금 가지: main. 열린 PR: 없음 (병합된 가지들은 남겨 둠)

## 2026-12-02 오후 (Aside) - v0.3 책 전체 검증 분류기 PR #3, 파이프라인 PR #6

- 사용자 요청: "책을 만들 때 파이프라인을 끝까지 통과하도록 해주고, 마지막에 국가별 저작권을 확인해주는 검증분류기를 만들어줘"
- 한 일:
  - 이 레포 PR #3 (`feat/book-verify-20261202`): `lib/verify.mjs`(분류기), `bin/verify.mjs`(명령), `test/verify.test.mjs`, `examples/sources.example.json`, `docs/08-book-verify.md`. 버전 0.3
  - smilepat/elt-book-pipeline PR #6 (`feat/rights-check-20261202`): `lib/rights.mjs`, `lib/rights-cli.mjs`, 9단계 검사 `rights_verified`, `book.mjs rights` 명령, 대장 틀, `docs/RIGHTS.md`, 스킬 안내. 새로 `init` 하는 교재만 받고 기존 교재 4종에는 요구하지 않음
  - Codex 리뷰 3건 반영: 불완전한 CC 표기, 숫자가 아닌 연도(이 레포), 나라 이름 부분 일치(파이프라인)
  - 파이프라인 사본에서 시범 교재를 명령으로 돌려 막히는 경우와 통과하는 경우를 확인
- 남은 일: 두 PR 병합(사용자 확인 뒤, 같이). STATUS.md "다음 할 일 후보"
- 주의할 점:
  - **분류 규칙은 이 레포에만 둔다.** 파이프라인은 결과 파일만 읽는다. 결과 형식(`elt-copyright.report/1`)의 칸 이름을 바꾸면 파이프라인 `lib/rights.mjs` 도 함께 고쳐야 한다 (읽는 칸: schema, sources_sha256, judge_year, sell_countries, problems, verdict.status, countries.<코드>.name, sources[].id·countries.<코드>.status·reason). 지문 계산(`sha256Text`: BOM 제거, CRLF→LF)도 두 레포가 같아야 한다
  - 파이프라인은 이 레포를 `ELT_REPOS_DIR`(없으면 홈 폴더)/elt-copyright 에서 찾는다. 다른 PC는 이 레포를 받아 둬야 `rights verify` 가 돈다
  - Aside 샌드박스에서는 파이프라인의 `test/print.test.mjs`, `test/art-report.test.mjs` 를 돌리지 못함(자식 프로세스). 병합 전 다른 PC에서 `node --test`
  - 웹 앱 화면은 바뀌지 않음(버전 표시만). 대장을 웹에서 적는 화면은 없음
- 지금 가지: main (열린 가지 `feat/book-verify-20261202`)
- 열린 PR: #3 https://github.com/smilepat/elt-copyright/pull/3 , 짝 PR https://github.com/smilepat/elt-book-pipeline/pull/6

## 2026-12-02 낮 (Aside) - PR #2 병합, 운영 배포 확인

- 한 일: 사용자 "병합해" 뒤 PR #2 를 main 에 병합. main 18개 파일이 로컬과 같음. 운영 주소 https://elt-copyright.vercel.app/ 가 v0.2 로 바뀌고 테스트 80/80
- 남은 일: 파이프라인 쪽 PR(안내 / 기계 검사)은 사용자 확인 대기. 다음 후보는 STATUS.md
- 주의할 점: 12-02 기준 elt-book-pipeline 은 🚦 비어 있음, 열린 PR 1개("Default to mark-free print PDFs", 다른 창 것). STATUS 의 `pc:` 는 DESKTOP-JDF6C5D
- 지금 가지: main (병합된 가지 `feat/pipeline-link-20261202`, `feat/gutenberg-checker-20261201` 는 남겨 둠)
- 열린 PR: 없음

## 2026-12-02 (Aside) - v0.2 파이프라인 연결 준비, PR #2

- 한 일:
  - `smilepat/elt-book-pipeline` 을 읽기만 하며 연결 자리를 파악 (고치지 않음). 가장 맞는 자리는 7단계 `07-gaps/GAPS.md` 의 "권리 / 지문 저작권" 줄
  - PR #2 (`feat/pipeline-link-20261202`): 판매국 8곳 추가(사후 50·60년 나라), 판매국 종합 판정, `app/report.js`(판단 기록 JSON·Markdown·점검표 한 줄), `bin/check.mjs` + `lib/cli.mjs`(터미널 명령), `test/check.test.mjs`, `docs/07-pipeline-link.md`, 주소 매개변수 `?id=&sell=&year=`
  - Codex 리뷰 1건(판매국 모두 해제 시 한국으로 바뀌던 문제)과 미리보기에서 찾은 화면 깨짐 1건 수정
- 남은 일: PR #2 병합(사용자 확인 뒤), 파이프라인 쪽 PR 2개(안내 / 기계 검사). STATUS.md "다음 할 일 후보"
- 주의할 점:
  - STATUS.md·HANDOFF.md 는 PR #2 에 넣지 않고 main 에서 따로 고침 (충돌 방지)
  - 이 PC(Aside 샌드박스)에서는 node 가 파일을 바로 못 열어 `node --preserve-symlinks --preserve-symlinks-main <파일>` 로 돌림. 자식 프로세스도 못 띄워서 명령 본체를 함수(`lib/cli.mjs` run)로 빼 테스트함. `node --test` 는 이 PC에서 파일을 못 찾아 `node test/check.test.mjs` 로 직접 돌림 (다른 PC에서는 `node --test` 확인 필요)
  - 추가한 나라의 옛 법, 사후 출판물 예외는 넣지 않음. 싱가포르 근거는 2차 자료(위키백과)
  - elt-book-pipeline 은 다른 PC가 자주 쓰는 레포. 고칠 때는 그 레포 STATUS 의 `pc:` 잠금과 🚦 칸 규칙을 따를 것
- 지금 가지: main (열린 가지 `feat/pipeline-link-20261202`)
- 열린 PR: #2 https://github.com/smilepat/elt-copyright/pull/2 (미리보기 https://elt-copyright-git-feat-pipelin-38caff-prompt-improvement-dm-pat.vercel.app/)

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
