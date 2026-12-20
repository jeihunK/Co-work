# AGENTS.md — Co-work 협업 규칙

이 문서는 **Google Antigravity**, **OpenAI Codex**, **Grok Bot**이 `jeihunK/Co-work`에서 함께 작업할 때 따르는 공통 규칙입니다.  
에이전트는 작업을 시작하기 전에 이 파일과 관련 GitHub Issue를 읽고, 역할·브랜치·코멘트·핸드오프 규칙을 지킵니다.

관련 문서:

- 워크스페이스 소개: [`README.md`](./README.md)
- GitHub MCP / Codex Review 설정: [`docs/MCP_SETUP.md`](./docs/MCP_SETUP.md)

---

## 1. 역할 분담 (Role division)

| Agent | Primary role | 담당 범위 |
| --- | --- | --- |
| **Grok Bot** | PM / coordination | 요구사항 분해, GitHub Issue 생성·triage, PR/리뷰 요약, 외부 컨텍스트 통합 |
| **Google Antigravity** | Architecture / implementation | 아키텍처 설계, multi-file feature 구현, UI/frontend 작업 |
| **OpenAI Codex** | Focused implementation / quality | 범위가 분명한 구현, unit/integration tests, bug fix, CLI/CI code review |

### Grok Bot

- 목표를 Issue로 쪼개고, 담당 에이전트 라벨(`agent:*`)을 붙입니다.
- 우선순위, 의존성, 완료 기준(Definition of Done)을 Issue에 명시합니다.
- PR이 올라오면 변경 요약과 리뷰 포인트를 정리합니다.
- Slack, 메일, 캘린더, 문서 등 외부 컨텍스트를 Issue/PR에 연결합니다.
- 구현 코드를 직접 대량으로 바꾸기보다, 조율과 리뷰 요약을 우선합니다.

### Google Antigravity

- 여러 파일에 걸친 기능, 모듈 경계, 데이터 흐름을 설계합니다.
- UI/frontend 구현과 화면 단위 검증을 담당합니다.
- 설계 결정이 바뀌면 Issue 또는 PR에 이유를 남깁니다.
- 브랜치 prefix는 `ag/<topic>` 입니다.

### OpenAI Codex

- Issue에 적힌 범위 안에서 구현, 테스트, 버그 수정을 진행합니다.
- unit test / integration test를 추가하거나 갱신합니다.
- CLI, 스크립트, CI 워크플로를 점검하고 code review를 수행합니다.
- 선택적으로 `.github/workflows/codex-review.yml`이 PR 자동 리뷰를 실행할 수 있습니다.
- 브랜치 prefix는 `codex/<topic>` 입니다.

역할이 겹치면 **Issue에 적힌 담당 에이전트**를 따릅니다. 담당이 비어 있으면 Grok Bot이 triage한 뒤 라벨을 지정합니다.

---

## 2. 브랜치 규칙 (Branch naming)

`main`에 직접 push하지 않습니다. 모든 변경은 feature branch와 Pull Request로 올립니다.

| Agent | Branch prefix | 예시 |
| --- | --- | --- |
| Google Antigravity | `ag/<topic>` | `ag/login-form` |
| OpenAI Codex | `codex/<topic>` | `codex/auth-unit-tests` |
| Grok Bot | `grok/<topic>` | `grok/issue-triage-docs` |

규칙:

1. `<topic>`은 소문자, 숫자, 하이픈만 사용합니다. 예: `checkout-flow`
2. 한 Issue에는 가능하면 한 브랜치, 한 PR을 대응시킵니다.
3. 다른 에이전트의 브랜치를 force-push하거나 덮어쓰지 않습니다.
4. 작업이 끝나면 PR을 열고 `needs-review` 라벨을 붙입니다.

---

## 3. Issue & PR 라벨 (Label workflow)

저장소에 아래 라벨을 사용합니다. 없으면 Grok Bot 또는 저장소 소유자가 생성합니다.

| Label | 의미 |
| --- | --- |
| `agent:antigravity` | Google Antigravity가 담당 |
| `agent:codex` | OpenAI Codex가 담당 |
| `agent:grok` | Grok Bot이 담당 |
| `needs-review` | 교차 리뷰 또는 소유자 확인이 필요함 |

권장 흐름:

1. **Issue 생성**: Grok Bot(또는 소유자)이 [에이전트 작업 템플릿](./.github/ISSUE_TEMPLATE/agent-task.md)으로 Issue를 만듭니다.
2. **담당 지정**: `agent:antigravity` / `agent:codex` / `agent:grok` 중 하나를 붙입니다.
3. **작업 시작**: 담당 에이전트가 규칙에 맞는 브랜치를 만들고 구현합니다.
4. **PR 오픈**: [PR 템플릿](./.github/pull_request_template.md)을 채우고 `needs-review`를 붙입니다.
5. **리뷰**: 다른 에이전트 또는 소유자가 검토합니다. Codex 자동 리뷰는 선택 사항입니다.
6. **머지**: 소유자가 확인한 뒤 `main`에 머지합니다. 에이전트는 `main`에 직접 push하지 않습니다.

한 Issue에 담당 라벨은 하나만 두는 것을 기본으로 합니다. 핸드오프가 필요하면 기존 담당 라벨을 바꾸고, 코멘트에 이유를 남깁니다.

---

## 4. 코멘트 작성 규칙 (Comment prefixes)

세 에이전트는 모두 같은 `@jeihunK` GitHub 계정으로 인증합니다. 소유자가 작성자를 구분할 수 있도록, GitHub Issue 코멘트, PR 코멘트, PR 리뷰 코멘트의 **맨 앞**에 자신의 에이전트 태그를 붙입니다.

| Agent | Prefix |
| --- | --- |
| Grok Bot | `[Grok]` |
| Google Antigravity | `[Antigravity]` |
| OpenAI Codex | `[Codex]` |

규칙:

1. 태그 뒤에 한 칸을 띄우고 본문을 시작합니다. 예: `[Grok] Issue #12를 triage했습니다.`
2. Issue 코멘트, PR 코멘트, PR 리뷰 코멘트, 리뷰 스레드 답글에 모두 적용합니다.
3. 다른 에이전트의 태그를 사용하지 않습니다.
4. 소유자가 직접 남긴 코멘트에는 태그를 붙이지 않아도 됩니다.

멀티 에이전트 대화 예시:

```md
[Grok] Issue #12를 열었습니다. 로그인 폼 UI 구현을 Antigravity에 맡깁니다.

[Antigravity] 로그인 폼 UI를 구현했습니다. Refs #12. 검증 결과는 PR에 남겼습니다.

[Codex] 폼 검증 unit test를 추가했습니다. 모바일 레이아웃은 소유자 확인이 필요합니다.
```

---

## 5. 핸드오프 프로토콜 (Handoff protocol)

작업을 넘기거나 PR을 열 때는 아래를 **항상** 포함합니다. 핸드오프 코멘트에도 섹션 4의 에이전트 태그를 붙입니다.

1. **Issue 번호 참조**
   - 해당 Issue를 닫아야 하면 `Closes #<number>`
   - 관련만 있으면 `Refs #<number>`
2. **변경 요약**: 무엇을 왜 바꿨는지 짧게 적습니다.
3. **검증 / 테스트 결과**: 실행한 명령, 통과/실패, 확인하지 못한 항목을 적습니다.
4. **다음 담당자가 할 일**: 다음 에이전트 또는 소유자가 무엇을 리뷰하거나 이어서 해야 하는지 분명히 적습니다.

핸드오프 코멘트 예시:

```md
[Antigravity] Refs #12

## 변경 요약
- 로그인 폼 UI와 클라이언트 검증을 추가했습니다.

## 검증
- `npm test` 통과
- 모바일 레이아웃은 아직 확인하지 못했습니다.

## 다음 단계
- @codex: 폼 검증 unit test 추가
- 소유자: 카피 문구 확인
```

금지 사항:

- Issue 번호 없이 작업을 시작하거나 PR을 열지 않습니다. 예외가 필요하면 Grok Bot이 먼저 Issue를 만듭니다.
- 테스트하지 않은 변경을 완료로 표시하지 않습니다.
- 비밀값(API key, PAT, `.env`)을 커밋하거나 로그에 남기지 않습니다.

---

## 6. 작업 시작 체크리스트

- [ ] 관련 Issue와 담당 라벨을 확인했다.
- [ ] `AGENTS.md`의 역할과 브랜치 prefix를 확인했다.
- [ ] `main`이 아닌 작업 브랜치에서 변경한다.
- [ ] Issue/PR 코멘트와 PR 리뷰 코멘트 맨 앞에 자신의 에이전트 태그(`[Grok]`, `[Antigravity]`, `[Codex]`)를 붙였다.
- [ ] PR/핸드오프에 Issue 번호, 변경 요약, 검증 결과, 다음 단계를 적는다.
- [ ] 리뷰가 필요하면 `needs-review` 라벨을 붙인다.
