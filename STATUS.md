---
progress: v0.2 배포 중 (https://elt-copyright.vercel.app/). v0.3 책 전체 검증 분류기는 PR #3, 파이프라인 9단계 검사는 elt-book-pipeline PR #6 (둘 다 검토 대기)
updated: 2026-12-02
pc: Aside
---

# STATUS

## 🚦 작업 중

(비어 있음)

## 지금 상태

- 기본 문서 4개 + 출처 모음 (2026-12-01, main)
- v0.1 Gutenberg 저작권 판단 앱, docs/05·06, ROADMAP: PR #1 main 병합 (2026-12-01)
- 배포: https://elt-copyright.vercel.app/ (Vercel 팀 prompt-improvement-DM-PAT, 프로젝트 elt-copyright). main에 올리면 자동 배포. 검색 차단(noindex). HANDOFF·STATUS·ROADMAP·records·scripts는 배포에서 제외(.vercelignore)
  - 규칙 테스트 46/46 통과, 실제 책(#61085 In our time, #863 Styles, #2600 War and Peace)으로 화면 확인

- **v0.2 (PR #2, 12-02 사용자 "병합해" 뒤 main 병합, 운영 주소에서 테스트 80/80 확인)**: 판매국 8곳 추가(모두 15곳), 판매국 종합 판정, 기계용 판단 기록(.json, `elt-copyright.record/1`), 파이프라인 7단계 점검표에 붙일 한 줄, 터미널 명령 `bin/check.mjs`, `docs/07-pipeline-link.md`. 테스트: 브라우저 80/80, Node 13/13. 미리보기: https://elt-copyright-git-feat-pipelin-38caff-prompt-improvement-dm-pat.vercel.app/
- elt-book-pipeline 은 읽기만 함 (고치지 않음). 그쪽 변경 제안은 `docs/07-pipeline-link.md` 4절 (PR #2 안)

- **v0.3 (PR #3, 가지 `feat/book-verify-20261202`, 병합 전 사용자 확인 필요)**: 책 전체 검증 분류기. 출처 대장(`elt-copyright.sources/1`)에 지문·그림·음원을 적으면 자료별·나라별로 분류(`lib/verify.mjs`, `bin/verify.mjs`, 결과 `elt-copyright.report/1`). 출처 7가지. `docs/08-book-verify.md`, `examples/sources.example.json`. 테스트: verify 14/14, check 13/13
- **짝 PR: smilepat/elt-book-pipeline #6** (가지 `feat/rights-check-20261202`): 새 교재의 9단계에 검사 `rights_verified` 와 `book.mjs rights` 명령. 이 레포의 분류기를 불러 씀. rights 테스트 15/15. **두 PR 은 같이 병합해야 함** (파이프라인이 `lib/verify.mjs` 를 찾음)

## 다음 할 일 후보

- PR #3 과 파이프라인 PR #6 확인 후 병합. 파이프라인 쪽은 병합 전에 다른 PC에서 `node --test` 전체를 돌릴 것 (Aside 샌드박스는 자식 프로세스를 띄우는 print·art-report 테스트를 못 돌림)
- 출처 대장을 웹 화면에서 적고 보기, 그림 라이브러리(elt-image-library) 목록에서 대장 채우기

- (12-02 파악) 파이프라인의 교재 4종은 모두 지문을 새로 씀. Gutenberg 판정이 당장 필요한 교재는 없고, china-reading-project 는 그림에 퍼블릭 도메인을 씀. 그래서 v0.3(내가 쓰는 책: 그림·AI·인용 출처 대장)이 지금 교재들에 더 직접 쓰임

- v0.2.x: 사망 연도 자동 보강(위키데이터), 미국 출판 연도 규칙 (ROADMAP 참고)
- ISBN 미부여 시 제재 조항 여부 확인 (도서관법 원문)
- docs/08 가공 유형별 지침
