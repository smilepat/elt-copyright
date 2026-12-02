---
progress: v0.1 배포 중 (https://elt-copyright.vercel.app/). v0.2 파이프라인 연결 준비는 PR #2 검토 대기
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

- **v0.2 (PR #2, 가지 `feat/pipeline-link-20261202`, 병합 전 사용자 확인 필요)**: 판매국 8곳 추가(모두 15곳), 판매국 종합 판정, 기계용 판단 기록(.json, `elt-copyright.record/1`), 파이프라인 7단계 점검표에 붙일 한 줄, 터미널 명령 `bin/check.mjs`, `docs/07-pipeline-link.md`. 테스트: 브라우저 80/80, Node 13/13. 미리보기: https://elt-copyright-git-feat-pipelin-38caff-prompt-improvement-dm-pat.vercel.app/
- elt-book-pipeline 은 읽기만 함 (고치지 않음). 그쪽 변경 제안은 `docs/07-pipeline-link.md` 4절 (PR #2 안)

## 다음 할 일 후보

- PR #2 확인 후 main 병합 (병합하면 운영 주소에 자동 배포)
- 파이프라인 쪽 작은 PR: PARTS.md 한 줄 + elt-book 스킬 안내 (사용자 확인 뒤, 그 레포의 🚦·pc 잠금 규칙 따름)
- 파이프라인 쪽 기능 PR: 결정 항목 `text_source` + 기계 검사 `rights_record`

- v0.2.x: 사망 연도 자동 보강(위키데이터), 미국 출판 연도 규칙 (ROADMAP 참고)
- ISBN 미부여 시 제재 조항 여부 확인 (도서관법 원문)
- docs/08 가공 유형별 지침
