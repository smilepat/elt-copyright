# 나라별 저작권 보호기간 (어문 저작물)

확인일: 2026-12-02 (아시아 8곳 추가). 앱(`app/rules.js`)의 판정 기준과 같습니다.

## 계산법

- 많은 나라는 **저자 사망 후 70년**이고, 사망한 **다음 해 1월 1일**부터 센다. 중국·대만·홍콩·베트남·태국·필리핀은 50년, 인도는 60년이다.
- 그래서 기준 연도 Y에 **사망 연도가 Y-(보호 연수+1) 이하**이면 만료된다. (예: 70년인 나라는 2026년에 1955년까지, 50년인 나라는 1975년까지 사망한 저자)
- 보호기간을 늘린 나라들은 **연장 전에 이미 끝난 권리를 되살리지 않는다.** 그래서 나라마다 "여기까지는 이미 만료"라는 고정 연도가 있다.

## 표 (2026년 기준)

| 나라 | 규칙 | 2026년에 만료된 저자 | 다음 변화 |
| --- | --- | --- | --- |
| 한국 | 사후 70년 (2013-07-01 연장) | **1962년까지 사망** | 1963년 사망 저자는 2034-01-01 만료 (2027~2033년은 새로 풀리는 저자 없음) |
| 미국 | 1978년 이전 출판물은 출판 후 95년 | **1930년까지 출판된 작품** | 매년 1월 1일 1년치 추가 (2027년: 1931년 작품) |
| 영국 | 사후 70년 | 1955년까지 사망 | 매년 1년씩 |
| EU | 사후 70년 (나라별 예외 있음) | 1955년까지 사망 | 매년 1년씩. 프랑스 전시 연장 등 예외 |
| 일본 | 사후 70년 (2018-12-30 연장) | **1967년까지 사망** | 1968년 사망 저자는 2039-01-01 만료 |
| 캐나다 | 사후 70년 (2022-12-30 연장) | **1971년까지 사망** | 1972년 사망 저자는 2043-01-01 만료 |
| 호주 | 사후 70년 (2005 연장) | 1955년까지 사망 (1955-01-01 이전 사망자는 고정 만료) | 매년 1년씩 |

## 아시아 판매국 (2026년 기준, v0.2 추가)

| 나라 | 규칙 | 2026년에 만료된 저자 | 주의 |
| --- | --- | --- | --- |
| 중국 | 사후 50년 (저작권법 제23조) | 1975년까지 사망 | 성명·수정·동일성 같은 인격권은 기한 없이 보호 |
| 대만 | 사후 50년 (저작권법 제30조) | 1975년까지 사망 | 사후 40~50년 사이 처음 공표된 작품은 공표 후 10년 |
| 홍콩 | 사후 50년 (Copyright Ordinance 제17조) | 1975년까지 사망 | |
| 베트남 | 사후 50년 | 1975년까지 사망 | 무명 저작물·사진 등은 공표 후 75년 (앱도 무명 저작물은 75년으로 계산) |
| 싱가포르 | 사후 70년 | 1955년까지 사망 | 사후에 처음 출판된 작품은 출판 후 70년 |
| 인도 | 사후 60년 (Copyright Act 제22조) | 1965년까지 사망 | 사후 출판물은 출판 후 60년 |
| 태국 | 사후 50년 (Copyright Act 제19조) | 1975년까지 사망 | 저자 사망 뒤 처음 출판된 작품은 출판 후 50년 |
| 필리핀 | 사후 50년 (IP Code 제213조) | 1975년까지 사망 | |

이 나라들의 예전 법(보호기간이 더 짧았던 시기)과 외국 작품에 대한 예외는 앱에 넣지 않았습니다. 사후 출판물 예외도 앱은 계산하지 않습니다.

## 예시 (2026년 기준)

| 저자 | 사망 | 한국 | 미국(1930년 이전 출판작) | 영국·EU | 일본 | 캐나다 | 호주 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 제인 오스틴 | 1817 | 가능 | 가능 | 가능 | 가능 | 가능 | 가능 |
| F. 스콧 피츠제럴드 | 1940 | 가능 | 가능 | 가능 | 가능 | 가능 | 가능 |
| 어니스트 헤밍웨이 | 1961 | 가능 | 가능 | 불가(2032~) | 가능 | 가능 | 불가(2032~) |
| 헤르만 헤세 | 1962 | 가능 | 가능 | 불가(2033~) | 가능 | 가능 | 불가(2033~) |
| 애거사 크리스티 | 1976 | 불가(2047~) | 가능 | 불가(2047~) | 불가(2047~) | 불가(2047~) | 불가(2047~) |

## 주의

- 무명·이명 저작물, 업무상 저작물은 **공표 후 70년** 등 다른 규칙을 따른다.
- 공동 저작물은 **마지막으로 사망한 저자** 기준.
- 한국은 외국에서 이미 보호기간이 끝난 외국인 저작물을 그 기간을 넘겨 보호하지 않는다 (저작권법 제3조 제4항, 상호주의).
- 이 표는 어문 저작물 기준이다. 사진·영상·음반은 규칙이 다르다.

## 출처

- 중국: 저작권법(2020 개정) 제22~23조, NPC 영문판 http://en.npc.gov.cn.cdurl.cn/2020-11/11/c_674691_2.htm
- 대만: Copyright Act 제30조 https://law.moj.gov.tw/Eng/LawClass/LawAll.aspx?media=print&pcode=J0070017
- 홍콩: Intellectual Property Department, Duration of copyright https://www.ip.gov.hk/en/types-of-ip/copyright/duration-of-copyright/index.html
- 베트남: ICLG Copyright Laws and Regulations 2027, Vietnam https://iclg.com/practice-areas/copyright-laws-and-regulations/vietnam
- 싱가포르: Wikipedia, List of copyright duration by country (Copyright Act 2021 s.28 인용) https://en.wikipedia.org/wiki/List_of_copyright_duration_by_country
- 인도: Copyright Act 1957 제22조 https://copyright.gov.in/Copyright_Act_1957/chapter_v.html
- 태국: Copyright Act B.E. 2537 제19조 https://www.ipthailand.go.th/images/26669/2566/laws/COPYRIGHT%20ACT%20B.E.%202537%20(1994).pdf
- 필리핀: IPOPHL Copyright Reference Book 2021, Sec. 213 https://ilaw.ipophil.gov.ph/pluginfile.php/150/mod_resource/content/2/Copyright%20Reference%20Book%202021.pdf

- 한국: 저작권법 제39조, 한국저작권보호원 만료저작물 안내 (SOURCES.md 참고)
- 미국: Duke CSPD Public Domain Day 2026 https://cspd.law.duke.edu/publicdomainday/2026
- 일본: 文化庁 보호기간 연장 FAQ https://www.bunka.go.jp/english/policy/copyright/pdf/93468601_03.pdf
- 캐나다: CIPO A guide to copyright https://ised-isde.canada.ca/site/canadian-intellectual-property-office/en/guide-copyright
- 호주: Australian Copyright Council / Attorney-General's Department https://www.ag.gov.au/sites/default/files/2025-08/duration-of-copyright-table_1.pdf
