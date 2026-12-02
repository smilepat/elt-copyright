# elt-copyright

영어 교재·도서 출판과 POD(주문형 인쇄) 판매에 필요한 **저작권·ISBN·납본** 정보를 모아 두는 레포입니다.
주식회사 커넥트에듀의 교재 제작, 고전 원서 재출판, 글로벌 POD 플랫폼 기획에 참고용으로 씁니다.

> 이 레포의 내용은 일반 정보입니다. 법률 자문이 아닙니다. 특정 작품을 크게 출판하기 전에는 저작권 전문 변호사나 한국저작권위원회 상담으로 확인하세요.

## 한눈에 보기

| 질문 | 짧은 답 |
| --- | --- |
| 저작권이 끝난 책을 만들어 팔아도 되나? | 됩니다. 단, 나라별로 정말 끝났는지, 번역본·삽화·주석에 남은 권리가 없는지 확인해야 합니다. |
| 한국에서 저작권이 끝난 저자는? | 1962년 12월 31일까지 사망한 저자. 1963년 사망자부터는 2033년 말 이후 순차 만료. |
| 미국에서 저작권이 끝난 책은? | 2026년 기준, 1930년 이전에 출판된 작품. |
| ISBN 없이 팔아도 되나? | 자체 쇼핑몰 판매는 가능. 다만 한국 도서관법은 도서 발행 시 ISBN을 받도록 정하고 있고, 서점·도서관 유통에는 사실상 필요. |
| 납본은? | ISBN 유무와 상관없이 발행일부터 30일 안에 국립중앙도서관에 2부. 안 하면 정가 10배 이하 과태료. |
| 아마존 KDP는? | 무료판이 이미 있으면 새 번역·주석·삽화 10장 이상 중 하나가 있어야 등록 가능. 종이책 ISBN은 KDP가 무료로 줌. |

## 책 전체 검증 분류기 (v0.3)

책에 들어가는 지문·그림·음원을 **출처 대장**에 한 줄씩 적으면, 자료마다 나라별로 가능 / 가능(추정) / 확인 필요 / 불가로 나누고 판매국 종합 판정을 냅니다.

```
node bin/verify.mjs examples/sources.example.json          # 예시 대장 검증
node bin/verify.mjs <대장.json> --out <폴더>                # rights_report.json 과 RIGHTS.md 저장
```

- 다루는 출처 7가지: 직접 만든 것, Project Gutenberg 원문, 저작권이 끝난 다른 저작물, 사거나 허락받은 것, 크리에이티브 커먼즈, AI 로 만든 것, 인용
- 원칙: 모르면 "확인 필요". 증빙이 없으면 "가능"으로 올리지 않음
- 교재 파이프라인(`smilepat/elt-book-pipeline`)의 9단계 검사 `rights_verified` 가 이 결과를 읽어, 불가·확인 필요가 있으면 통과를 막습니다. 파이프라인에서는 `node bin/book.mjs rights <교재> verify`
- 대장 적는 법과 분류 규칙: [docs/08-book-verify.md](docs/08-book-verify.md)

## Gutenberg 저작권 판단기 (앱, v0.3)

바로 쓰기: <https://elt-copyright.vercel.app/>

Project Gutenberg 책을 골라 판매할 나라와 가공 방식을 정하면, 나라별 판정과 해야 할 일을 알려 줍니다.

1. **책 찾기**: Gutenberg 번호나 제목·저자로 찾기 (도서 7만 8천여 권 목록 내장)
2. **판매할 나라와 사용할 부분**: 판매국을 고르고, 저자·번역자·편집자·삽화가별로 쓸지 고르고, 빈 사망 연도는 직접 입력
3. **나라별 판정**: 15곳 (한국·미국·영국·EU·일본·캐나다·호주 + 중국·대만·홍콩·베트남·싱가포르·인도·태국·필리핀). 고른 판매국만 모은 종합 판정, 불가면 몇 년부터 가능한지도 표시
4. **가공 방식별 체크리스트**: 재출판, 주석판, 번역, 축약·개작, 삽화, 지문 발췌, 오디오
5. **표기 정리 도구**: PG 머리말·꼬리말과 "Gutenberg" 표기 제거
6. **판단 기록 내보내기**: 사람용 `.md` 와 기계용 `.json`, 그리고 교재 파이프라인 7단계 점검표에 붙여 넣을 한 줄

주소로 바로 열기: `https://elt-copyright.vercel.app/app/?id=61085&sell=KR,CN&year=2027` (책 번호, 판매국, 출간 예정 연도)

### 터미널 명령

웹 화면 없이 같은 판정과 기록을 만듭니다 (Node 18 이상, 설치할 패키지 없음).

```
node bin/check.mjs 61085 --sell KR,CN --year 2027          # 판정 보기
node bin/check.mjs 61085 --sell KR,CN --out rights         # rights/ 에 .md 와 .json 저장
node bin/check.mjs --search "austen pride"                 # 책 번호 찾기
node bin/check.mjs --help
```

종료 코드: 0 판매국 모두 가능(추정 포함) / 1 판매 불가 나라 있음 / 2 확인 필요 / 3 사용법 오류.

### 교재 파이프라인과 연결

`smilepat/elt-book-pipeline` 7단계 점검표의 "권리 / 지문 저작권" 줄에 판단 기록을 근거로 적습니다. 순서와 기록 형식은 [docs/07-pipeline-link.md](docs/07-pipeline-link.md).

### 앱 실행

- **간단히**: `app/index.html`을 브라우저로 열고, 목록을 자동으로 못 읽으면 "목록 파일 직접 열기"에서 `app/data/pg-catalog.json.gz`를 고릅니다.
- **웹 서버로**: 레포 폴더에서 `npx serve .` 또는 `python -m http.server` 실행 후 `http://localhost:포트/app/` 열기
- **테스트**: `app/tests.html`을 열면 판정 규칙과 기록 형식 80개를 검사합니다. 터미널 명령과 검증 분류기는 `node --test` (27개: `test/check.test.mjs` 13, `test/verify.test.mjs` 14).
- **도서 목록 갱신**: `scripts/build-catalog.js` 머리말 참고

## 문서 목록

- [docs/01-public-domain-books.md](docs/01-public-domain-books.md): 저작권 만료 책 출판·판매 (한국·미국 기준, 함정)
- [docs/02-isbn-legal-deposit-korea.md](docs/02-isbn-legal-deposit-korea.md): 한국 ISBN 발급과 납본 의무
- [docs/03-amazon-kdp-public-domain.md](docs/03-amazon-kdp-public-domain.md): 아마존 KDP의 공공 영역 도서 규칙과 ISBN
- [docs/04-connectedu-recommendations.md](docs/04-connectedu-recommendations.md): 커넥트에듀 적용 제안
- [docs/05-gutenberg-guide.md](docs/05-gutenberg-guide.md): Project Gutenberg 텍스트 이용 지침 (상표, 머리말·꼬리말, 미국 밖 이용)
- [docs/06-country-terms.md](docs/06-country-terms.md): 나라별 보호기간 표와 계산법 (15곳)
- [docs/07-pipeline-link.md](docs/07-pipeline-link.md): 교재 파이프라인(elt-book-pipeline)과 연결하기, 판단 기록 형식
- [docs/08-book-verify.md](docs/08-book-verify.md): 책 전체 검증 (출처 대장 적는 법, 출처별 분류 규칙, 파이프라인 9단계 검사)
- [ROADMAP.md](ROADMAP.md): 발전 계획 (남의 책 가공 + 내가 쓰는 책)
- [records/](records/): 책별 판단 기록
- [SOURCES.md](SOURCES.md): 출처 모음

## 업데이트 규칙

- 법령·플랫폼 규정은 바뀝니다. 각 문서 맨 위의 "확인일"을 고치고, 근거 링크를 SOURCES.md에 추가하세요.
- 새 주제(예: 이미지·폰트 저작권, 해외 각국 보호기간, AI 생성물 저작권)는 `docs/0N-주제.md`로 추가합니다.
