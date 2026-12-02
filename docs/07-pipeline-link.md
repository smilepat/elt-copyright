# 교재 파이프라인(elt-book-pipeline)과 연결하기

확인일: 2026-12-02 (elt-book-pipeline main, 단계 10개·통과 검사 30개 기준으로 읽음)

> **2026-12-02 더함:** 책 전체를 한 번에 검증하는 분류기(`bin/verify.mjs`)와 파이프라인 9단계 검사 `rights_verified` 를 만들었습니다. 새 교재는 그 길을 씁니다: [docs/08-book-verify.md](08-book-verify.md). 아래 2절(점검표에 한 줄 붙이기)은 원문 한 권을 따로 볼 때와, 검사가 생기기 전에 만든 교재에 그대로 쓸 수 있습니다. 4절의 제안 가운데 기계 검사는 9단계 검사로 바꾸어 구현했습니다 (`text_source` 결정 항목은 만들지 않고, 출처 대장의 `origin` 으로 대신함).

`smilepat/elt-book-pipeline`은 교재 한 종을 0~9단계로 끌고 가며 단계마다 통과 검사를 받는 도구입니다.
이 문서는 **저작권이 끝난 원문을 가져와 가공하는 교재**에서, 이 레포의 판단 기록을 파이프라인에 넣는 방법을 적습니다.

## 1. 파이프라인에서 권리를 다루는 자리

| 단계 | 파이프라인에 있는 것 | 이 레포에서 쓰는 것 |
| --- | --- | --- |
| 2 대상 | 결정 `country` (판매할 나라) | 앱 "판매할 나라", 명령 `--sell` |
| 4 문체 | 확인 `no_overlap` (기준 타이틀과 6낱말 연속 겹침 0곳) | 가공 체크리스트 "다른 회사 리더를 베끼지 않기" |
| 5 디자인 | 결정 `art_source` 의 "퍼블릭 도메인", 확인 `rights_marked` (그림 자리마다 권리 상태) | 앱 "원본 삽화·사진도 함께 씀", 명령 `--use art` |
| 6 시험 단원 | 확인 `sample_ready` (남의 글이 없고 사진마다 출처·라이선스) | 판단 기록 첨부 |
| 7 점검표 | `07-gaps/GAPS.md` 의 **권리 / 지문 저작권 (★)**, 그림·사진 권리 (★), ISBN·출판 주체 | **판단 기록을 근거로 적는 자리** (아래 2절) |
| 9 시작 | `09-start/LOCK.md` 에 기준 파일 해시 | 판단 기록 .json 도 함께 잠금 (권장) |

지금 파이프라인은 "지문은 새로 쓴다"를 전제로 합니다. 지문 출처를 묻는 결정 항목과 나라별 저작권 검사는 없습니다 (4절의 제안 참고).

## 2. 지금 바로 쓰는 법 (파이프라인 코드를 고치지 않음)

1. 원문마다 판단 기록을 만듭니다. 둘 중 편한 쪽으로.
   - 웹: <https://elt-copyright.vercel.app/app/?id=61085&sell=KR,CN&year=2027> 처럼 열고, 6단계에서 `.md` 와 `.json` 을 내려받습니다.
   - 터미널: `node bin/check.mjs 61085 --sell KR,CN --year 2027 --out <교재 폴더>/rights`
2. 두 파일을 교재 기록 폴더의 `rights/` 에 넣습니다. (제안 위치: 파이프라인 레포 `books/<교재>/rights/`, 산출물을 교재 레포에 두는 교재는 그 레포의 `pipeline/rights/`.)
3. 7단계 `GAPS.md` 의 "권리 / 지문 저작권" 줄을 채웁니다.
   - 상태 칸: 종합 판정이 **가능**일 때만 `정함`. 불가·확인 필요면 적지 않습니다 (★ 항목이라 미룰 수 없으므로 판매국·원문을 바꾸거나 정보를 보충해 다시 판정).
   - 내용·근거 칸: 앱 6단계 "교재 파이프라인에 넣기"의 글, 또는 명령 출력의 "근거 칸" 글을 그대로 붙여 넣습니다. 표 칸을 깨는 세로선은 들어 있지 않습니다.
4. 원본 삽화를 쓰면 5단계 `ART-PLAN.md` 의 그 그림 자리 권리 상태에도 같은 기록을 적습니다.

주의: 이 방법에서는 파이프라인의 기계 검사(`gaps_table`)가 근거 칸이 비었는지만 봅니다. 판정이 불가인데 `정함`으로 적어도 기계는 막지 못합니다. 그래서 4절의 검사를 제안합니다.

## 3. 판단 기록 형식 (`elt-copyright.record/1`)

`.json` 은 다른 도구가 읽으라고 만든 파일입니다. `app/report.js` 의 `buildRecord` 가 만들고, 웹 앱과 터미널 명령이 같은 형식을 냅니다.

| 필드 | 뜻 |
| --- | --- |
| `schema` | 항상 `"elt-copyright.record/1"` |
| `tool.version`, `tool.catalog_built` | 판정한 도구 버전, 도서 목록 날짜 |
| `created`, `judge_year` | 만든 날, 판단 기준 연도(출간 예정 연도) |
| `source` | `type: "gutenberg"`, `id`, `title`, `language`, `url` |
| `people[]` | 이름, 역할, `use`(사용 여부), `death`(목록의 사망 연도), `death_input`(직접 입력) |
| `us_copyright` | `public_domain` / `copyrighted` / `unknown` |
| `sell_countries` | 판매할 나라 코드 배열 |
| `countries.<코드>` | `status`(`ok`/`likely`/`check`/`no`), `status_ko`, `free_from`(몇 년부터 가능), `reason`, `sell` |
| `verdict` | 판매국만 모은 종합 판정: `status`, `blocked`(불가 나라), `check`(확인 필요 나라) |
| `processes` | 가공 방식 (`annotated`, `translation` 등) |
| `cleaning` | PG 표기 정리 결과 (웹에서 정리 도구를 썼을 때만) |

나라 코드: `KR US UK EU JP CA AU CN TW HK VN SG IN TH PH` (기준은 `docs/06-country-terms.md`).

터미널 명령의 종료 코드: `0` 판매국 모두 가능(추정 포함) / `1` 판매 불가 나라 있음 / `2` 확인 필요 / `3` 사용법 오류·책 없음.
다른 Node 도구에서는 `lib/cli.mjs` 의 `makeRecord(id, 옵션)` 과 `exitCodeOf(기록)` 을 불러 쓸 수 있습니다.

## 4. 파이프라인 쪽에 제안하는 변경 (아직 하지 않음, 사용자 확인 뒤)

파이프라인 레포를 고치는 일이라 별도 PR 로 올리고 확인을 받습니다. 그 레포의 규칙(패키지 추가 없음, 단계 key·항목 id 바꾸지 않음, 기계 검사를 더하면 빈 틀이 실패하는 테스트 추가, 🚦 칸과 `pc:` 잠금)을 따릅니다.

**가. 안내만 (작은 PR)**
- `docs/PARTS.md` "이미 있는 부품" 표에 한 줄: 7단계 지문 저작권 판정 = elt-copyright 앱·명령
- `skills/elt-book/SKILL.md` 에 "지문이 저작권 만료 원문이면 판단 기록을 만든다" 안내
- `templates/07-gaps/GAPS.md` 는 그대로 둠 (행 이름을 바꾸면 기존 교재 점검표와 어긋남)

**나. 기계 검사 (기능 PR)**
- 새 결정 항목 `text_source` (지문을 어디서 구하나): a 새로 씀 / b 저작권이 끝난 원문을 가공 / c 허락받은 글. 넣을 단계는 3단계(plan) 제안. 기존 교재 4종은 답이 없으므로 "답이 없으면 a 로 본다"로 둬야 기존 통과 상태가 깨지지 않음
- 새 기계 검사 `rights_record` (7단계, `text_source` 가 b 일 때만):
  - `rights/*.json` 이 1개 이상 있고 `schema` 가 `elt-copyright.record/1`
  - 기록마다 2단계 `country` 답에 해당하는 나라가 `sell_countries` 에 있고 `verdict.status` 가 `ok` 또는 `likely`
  - `judge_year` 가 올해보다 과거가 아님 (해가 바뀌면 다시 판정)
- 넘어야 할 것:
  - 2단계 `country` 답(선택지 글자 또는 "1=베트남" 같은 글)을 나라 코드로 바꾸는 대응표
  - 지금 `when` 조건은 답 하나와 같은지만 봄. 그대로 쓸 수 있게 `text_source` 를 하나만 고르는 항목으로 둠
  - 파이프라인은 다른 레포 파일을 `ELT_REPOS_DIR` 아래 로컬 경로로 읽음. 기록 파일을 읽기만 하고 다시 판정하지 않으면 이 레포의 코드를 불러올 필요가 없음

## 5. 한계

- 이 앱은 Project Gutenberg 목록에 있는 책만 판정합니다. 다른 곳에서 가져온 원문, 새로 쓰는 지문의 인용·그림·AI 생성물은 ROADMAP v0.3(내가 쓰는 책)에서 다룹니다.
- 판정은 일반 기준의 1차 판단이며 법률 자문이 아닙니다.
