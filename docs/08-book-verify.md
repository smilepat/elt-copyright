# 책 전체 검증: 출처 대장과 검증 분류기

확인일: 2026-12-02 (v0.3)

책 한 권에는 지문, 그림, 사진, 음원이 여러 곳에서 들어옵니다. **출처 대장**에 자료를 한 줄씩 적으면, **검증 분류기**가 자료마다 나라별로 쓸 수 있는지 나누고 판매국 종합 판정을 냅니다.

- 분류: 가능 / 가능(추정) / 확인 필요 / 불가
- 원칙: 모르면 "확인 필요". 증빙이 없으면 "가능"으로 올리지 않습니다.
- 일반 기준에 따른 1차 판단이며 법률 자문이 아닙니다.

## 1. 쓰는 법

```
node bin/verify.mjs examples/sources.example.json              # 화면으로 보기
node bin/verify.mjs <대장.json> --out <폴더>                    # rights_report.json 과 RIGHTS.md 저장
node bin/verify.mjs <대장.json> --sell KR,CN --year 2027        # 판매국·기준 연도를 바꿔 보기
```

종료 코드: `0` 판매국 모두 가능(추정 포함) / `1` 불가 있음 / `2` 확인 필요 / `3` 사용법 오류·파일 없음.

교재 파이프라인(`elt-book-pipeline`)에서는 이 명령을 직접 부르지 않고 `node bin/book.mjs rights <교재> verify` 를 씁니다 (4절).

## 2. 출처 대장 (`elt-copyright.sources/1`)

예시: [`examples/sources.example.json`](../examples/sources.example.json)

```json
{
  "schema": "elt-copyright.sources/1",
  "book": "교재 이름",
  "judge_year": 2027,
  "sell_countries": ["KR", "CN"],
  "sources": [ { "id": "T01", "kind": "text", "where": "Unit 1 지문", "origin": "own", "creator": "주식회사 커넥트에듀" } ]
}
```

| 칸 | 뜻 |
| --- | --- |
| `judge_year` | 출간 예정 연도. 비우면 올해 |
| `sell_countries` | 판매할 나라 코드: `KR US UK EU JP CA AU CN TW HK VN SG IN TH PH` |
| `sources[].id` | 자료 이름. 겹치면 안 됨 (예: T01, P03, A01) |
| `sources[].kind` | `text` 글 / `image` 그림·사진 / `audio` 음원 / `font` 글꼴 / `other` |
| `sources[].where` | 책의 어디에 쓰는지 (권장) |
| `sources[].origin` | 어디서 왔는지. 아래 7가지 가운데 하나 |
| `sources[].evidence` | 증빙: 주소나 파일 위치. `public_domain`, `licensed`, `cc`, `ai` 는 없으면 "확인 필요" |

밑줄(`_`)로 시작하는 칸(`_help`, `_note`)은 설명용이라 검증에 쓰지 않습니다.

## 3. 출처별로 적을 것과 분류 규칙

### `own` 직접 만든 것 (새로 쓴 지문·문항, 직접 그린 그림, 직접 녹음)

- 적을 것: `creator` (누가 만들었는지). 외주라면 권리를 넘겨받은 계약을 `evidence` 에
- 분류: `creator` 가 있으면 모든 나라 가능, 없으면 확인 필요
- 주의: 남의 글을 고쳐 쓴 것은 `own` 이 아닙니다. 원문의 출처로 적습니다.

### `gutenberg` Project Gutenberg 원문

- 적을 것: `pg_id` (번호). 필요하면 `use` (`["editorial"]` 서문·주석도 씀, `["art"]` 원본 삽화도 씀), `death` (`{"이름 일부": 연도}` 사망 연도 직접 입력), `first_pub_year`, `us_copyright` (`"pd"` 또는 `"copyrighted"`)
- 분류: 저자·번역자(와 `use` 로 고른 사람)의 사망 연도로 나라마다 판정. 규칙은 `docs/06-country-terms.md`. 미국은 `us_copyright` 를 적지 않으면 "가능(추정)"

### `public_domain` 저작권이 끝난 다른 저작물 (옛 그림, 다른 곳에서 구한 옛 글)

- 적을 것: `creators` (`[{"name": "...", "death": 1920}]`) 또는 작자 미상이면 `anonymous: true`, 그리고 `first_pub_year`, `evidence`
- 분류: 사망 연도로 나라마다 판정. 미국만 출판 연도로 판정

| 미국: 처음 출판된 해 | 분류 |
| --- | --- |
| 기준 연도 - 96 이전 (2026년이면 1930년까지) | 가능 |
| 그 뒤 ~ 1963년 | 확인 필요 (저작권을 갱신하지 않았으면 끝남. 갱신 기록 확인) |
| 1964 ~ 1977년 | 불가 (출판 후 95년) |
| 1978년 이후 | 사후 70년으로 판정 |

### `licensed` 사거나 허락받은 것 (스톡 사진, 음원, 허락받은 글)

- 적을 것: `licensor` (누구에게서), `license` (어떤 조건), `commercial` (`true`/`false`), `territories` (`"worldwide"` 또는 나라 코드 목록), 있으면 `expires` (끝나는 날), `evidence`
- 분류: 상업 이용이 안 되면 불가. 라이선스 지역에 없는 나라는 불가. `expires` 의 해가 기준 연도보다 앞서면 불가. 빠진 칸이 있으면 확인 필요

### `cc` 크리에이티브 커먼즈

- 적을 것: `license` (예: `CC BY 4.0`), `attribution` (책에 넣을 출처 표시 글), `modified` (`true`/`false`), `evidence`

| 라이선스 | 분류 |
| --- | --- |
| CC0, Public Domain Mark | 가능 |
| BY | 출처 표시 글이 있으면 가능, 없으면 확인 필요 |
| NC 가 들어간 것 | 불가 (판매하는 책에 쓸 수 없음) |
| ND 가 들어간 것 | 고쳐 썼으면 불가, 그대로 쓰면 가능, 적지 않았으면 확인 필요 |
| SA 가 들어간 것 | 가능(추정). 그 자료를 고쳐 쓰면 같은 조건으로 공개해야 함 |

### `ai` AI 로 만든 것

- 적을 것: `tool` (만든 도구), `commercial_use` (도구 약관의 상업 이용 가능 여부 `true`/`false`), `evidence` (날짜·프롬프트를 적은 기록의 위치)
- 분류: 상업 이용 가능하고 증빙이 있으면 가능. 약관이 금지하면 불가. 모르면 확인 필요
- 주의: AI 생성물 표시 의무는 나라마다 다르고 이 분류기는 보지 않습니다. 파이프라인 7단계 점검표의 "AI 생성물 표시 의무" 줄에서 따로 정합니다.

### `quote` 인용

- 적을 것: `from` (어디서), `reviewed` (사람이 인용 요건을 확인했으면 `true`)
- 분류: 확인했으면 가능(추정), 아니면 확인 필요. 인용 요건(출처 표시, 필요한 만큼만, 본문이 주가 됨)은 나라마다 달라 "가능"으로 올리지 않습니다.

## 4. 검증 결과 (`elt-copyright.report/1`) 와 교재 파이프라인

`--out` 을 주면 두 파일이 생깁니다.

- `rights_report.json`: 기계가 읽는 결과. `verdict.status` (종합), `sources[].countries.<코드>` (자료별·나라별 분류와 이유), `countries.<코드>.blocked_sources`, `sources_sha256` (대장의 지문), `judge_year`, `sell_countries`
- `RIGHTS.md`: 사람이 읽는 표 (자료 × 판매국), 고칠 것, 한 번 더 볼 것

`elt-book-pipeline` 은 새 교재의 9단계에서 `rights_report.json` 을 읽어 통과시킬지 봅니다 (검사 `rights_verified`).

```
node bin/book.mjs scaffold <교재> 9        # 대장 틀 받기 (09-start/rights_sources.json)
node bin/book.mjs rights <교재> verify     # 이 레포의 분류기를 불러 결과를 적는다
node bin/book.mjs gate <교재> 9            # 불가·확인 필요가 있으면 통과 못 함
node bin/book.mjs rights <교재> check      # 출간 전에 한 번 더
```

파이프라인은 이 레포를 `ELT_REPOS_DIR`(없으면 홈 폴더) 아래 `elt-copyright` 폴더에서 찾습니다. 대장을 검증 뒤에 고치면 지문이 달라져 결과가 낡은 것이 되고, 다시 검증해야 합니다.

## 5. 분류기가 보지 않는 것

- 글의 표절·겹침 (파이프라인 4단계 `no_overlap`, 원고 검사기가 봄)
- 상표, 초상권, 인물·브랜드 이름 사용
- AI 생성물 표시 의무, 교재 심의·검정 같은 현지 규정
- 스톡 라이선스의 인쇄 부수 제한 같은 세부 조건 (증빙을 읽고 사람이 확인)
- 적힌 내용이 사실인지. 대장에 적은 것을 믿고 분류합니다. 그래서 증빙 위치를 꼭 적습니다.

## 출처

- 나라별 보호기간: `docs/06-country-terms.md`
- 미국 출판 연도 기준: Duke CSPD Public Domain Day 2026 https://cspd.law.duke.edu/publicdomainday/2026 (1930년 작품이 2026-01-01 만료, 1978년 이전 출판물은 95년)
- 크리에이티브 커먼즈 라이선스 조건: https://creativecommons.org/licenses/
