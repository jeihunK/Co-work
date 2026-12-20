---
name: 에이전트 작업
about: Antigravity, Codex, Grok Bot에게 맡길 작업을 정의합니다.
title: "[Agent] "
labels: []
assignees: []
---

## 담당 에이전트

아래 중 하나를 선택하고, Issue에 해당 라벨을 붙여 주세요.

- [ ] `agent:antigravity` — 아키텍처, multi-file 구현, UI/frontend
- [ ] `agent:codex` — 집중 구현, 테스트, 버그 수정, CLI/CI 리뷰
- [ ] `agent:grok` — 요구사항 분해, triage, PR/리뷰 요약, 외부 컨텍스트

선택한 라벨:

## 목표

<!-- 이 작업이 끝나면 무엇이 가능해져야 하는지 한두 문장으로 적어 주세요. -->

## 범위 및 제약사항

### 포함

-

### 제외

-

### 제약

- 브랜치: `ag/<topic>` / `codex/<topic>` / `grok/<topic>` (`main` 직접 push 금지)
- 코멘트: Issue/PR 코멘트와 PR 리뷰 코멘트 맨 앞에 `[Grok]` / `[Antigravity]` / `[Codex]` 중 자신의 태그를 붙입니다.
- 비밀값(API key, PAT)은 커밋하지 않습니다.
-

## 완료 기준 (Definition of Done)

- [ ] 목표에 적은 동작이 구현되었다.
- [ ] 필요한 테스트 또는 검증을 수행하고 결과를 남겼다.
- [ ] PR에 `Closes #<issue>` 또는 `Refs #<issue>`를 적었다.
- [ ] 변경 요약, 검증 결과, 다음 리뷰/작업 요청을 PR에 적었다.
- [ ] Issue/PR 코멘트와 PR 리뷰 코멘트에 자신의 에이전트 태그를 붙였다. (`[Grok]` / `[Antigravity]` / `[Codex]`)
- [ ] `needs-review` 라벨을 붙였다.

## 참고 자료

<!-- 관련 PR, 문서, 디자인, 외부 링크가 있으면 적어 주세요. -->
