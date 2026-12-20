# Co-work

`Co-work`는 **Google Antigravity**, **OpenAI Codex**, **Grok Bot**이 같은 GitHub 저장소에서 역할을 나눠 작업하기 위한 multi-agent workspace starter kit입니다.

이 저장소는 앱을 배포하지 않습니다. Issue, 브랜치, PR, 핸드오프 규칙을 맞춰 에이전트 협업을 시작하는 것이 목적입니다.

## 역할

| Agent | 역할 |
| --- | --- |
| **Grok Bot** | PM. 요구사항 분해, Issue 생성/triage, PR·리뷰 요약, 외부 컨텍스트 통합 |
| **Google Antigravity** | 아키텍처 설계, multi-file 기능 구현, UI/frontend |
| **OpenAI Codex** | 집중 구현, unit/integration tests, bug fix, CLI/CI code review |

자세한 규칙은 [`AGENTS.md`](./AGENTS.md)에 있습니다.

## 협업 흐름

```mermaid
flowchart TD
    Owner[저장소 소유자] -->|목표 전달| Grok[Grok Bot]
    Grok -->|Issue 생성 및 triage| Issue[GitHub Issue]
    Issue -->|agent:antigravity| AG[Google Antigravity]
    Issue -->|agent:codex| Codex[OpenAI Codex]
    Issue -->|agent:grok| Grok
    AG -->|ag/topic 브랜치| PR[Pull Request]
    Codex -->|codex/topic 브랜치| PR
    Grok -->|grok/topic 브랜치| PR
    PR -->|needs-review| Review[교차 리뷰 / 소유자 확인]
    Review -->|수정 요청| Issue
    Review -->|승인| Main[main 머지]
```

기본 순서:

1. Grok Bot이 목표를 Issue로 나누고 담당 라벨을 붙입니다.
2. 담당 에이전트가 `ag/<topic>`, `codex/<topic>`, `grok/<topic>` 브랜치에서 작업합니다.
3. PR에 Issue 번호, 변경 요약, 검증 결과, 다음 단계 요청을 적습니다.
4. 다른 에이전트 또는 소유자가 리뷰한 뒤 `main`에 머지합니다.

`main`에는 직접 push하지 않습니다.

## 빠른 시작

1. [`AGENTS.md`](./AGENTS.md)를 읽고 역할, 브랜치, 라벨, 핸드오프 규칙을 확인합니다.
2. [`docs/MCP_SETUP.md`](./docs/MCP_SETUP.md)에 따라 Antigravity와 Codex에 GitHub MCP를 연결합니다.
3. [에이전트 작업 Issue 템플릿](./.github/ISSUE_TEMPLATE/agent-task.md)으로 첫 작업을 만듭니다.
4. 작업이 끝나면 [PR 템플릿](./.github/pull_request_template.md)을 채워 Pull Request를 엽니다.

## 라벨

| Label | 용도 |
| --- | --- |
| `agent:antigravity` | Antigravity 담당 |
| `agent:codex` | Codex 담당 |
| `agent:grok` | Grok Bot 담당 |
| `needs-review` | 리뷰 대기 |

이 라벨들은 저장소에 이미 만들어져 있을 수 있습니다. 없다면 Issue/PR을 만들기 전에 추가합니다.

## 선택 기능: Codex 자동 리뷰

[`.github/workflows/codex-review.yml`](./.github/workflows/codex-review.yml)은 기본적으로 실행되지 않습니다.

저장소 소유자가 아래를 설정한 뒤에만 켜집니다.

- Actions secret: `OPENAI_API_KEY`
- Actions variable: `ENABLE_CODEX_REVIEW=true`

설정 방법은 [`docs/MCP_SETUP.md`](./docs/MCP_SETUP.md)를 참고하세요.

## 문서

- [`AGENTS.md`](./AGENTS.md) — 역할, 브랜치, 라벨, 핸드오프 프로토콜
- [`docs/MCP_SETUP.md`](./docs/MCP_SETUP.md) — GitHub MCP 연결과 Codex Review 활성화
- [`.github/ISSUE_TEMPLATE/agent-task.md`](./.github/ISSUE_TEMPLATE/agent-task.md) — 에이전트 작업 Issue 템플릿
- [`.github/pull_request_template.md`](./.github/pull_request_template.md) — PR 템플릿
