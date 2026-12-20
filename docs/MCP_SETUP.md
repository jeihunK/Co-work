# GitHub MCP 및 Codex Review 설정

이 문서는 `jeihunK/Co-work`를 **GitHub MCP**로 연결하는 방법과, 선택 사항인 **Codex 자동 PR 리뷰**를 켜는 방법을 정리합니다.

협업 규칙은 [`AGENTS.md`](../AGENTS.md)를 참고하세요.

---

## 준비물

1. 이 저장소에 접근할 수 있는 GitHub 계정
2. GitHub Personal Access Token (PAT) 또는 각 도구의 OAuth 로그인
3. Google Antigravity IDE 및/또는 OpenAI Codex CLI

PAT는 [GitHub token 설정](https://github.com/settings/tokens)에서 만듭니다. 최소 권한부터 시작하고, 도구 호출이 실패할 때만 scope를 추가합니다.

권장 scope 예시:

- `repo` — private 저장소의 Issue, PR, 코드 접근
- `read:org` — 조직 멤버십 조회가 필요할 때
- `read:user` — 사용자 프로필 조회가 필요할 때
- `workflow` — Actions 워크플로를 다룰 때만

토큰은 채팅, 커밋, `mcp_config.json`의 저장소 사본에 넣지 않습니다. 전역 설정 파일이나 환경 변수에만 둡니다.

공식 원격 GitHub MCP 서버:

```text
https://api.githubcopilot.com/mcp/
```

로컬 실행이 필요하면 공식 Docker 이미지를 사용합니다.

```text
ghcr.io/github/github-mcp-server
```

예전에 쓰이던 `@modelcontextprotocol/server-github` npm 패키지는 더 이상 공식 경로가 아닙니다.

---

## 1. Google Antigravity IDE

Antigravity는 MCP 서버를 아래 파일에서 읽습니다.

| 범위 | 경로 | 용도 |
| --- | --- | --- |
| Global | `~/.gemini/config/mcp_config.json` | 개인 토큰이 들어가는 기본 위치 |
| Workspace | `.agents/mcp_config.json` | 이 저장소에서만 쓰는 설정. 토큰을 넣지 말 것 |

Windows 전역 경로: `C:\Users\<USERNAME>\.gemini\config\mcp_config.json`

### 방법 A. 내장 MCP Store

1. Antigravity IDE를 엽니다.
2. 에이전트 사이드 패널 상단의 `…` 메뉴에서 **MCP Servers**를 선택합니다.
3. GitHub 서버가 목록에 있으면 **Install**을 누르고 화면 안내를 따릅니다.
4. Store 설치가 Docker 오류 등으로 실패하면 방법 B의 원격 서버 설정을 사용합니다.

커스텀 서버를 직접 넣을 때:

1. `…` → **MCP Servers** → **Manage MCP Servers**
2. **View raw config**
3. `mcp_config.json`을 수정한 뒤 Antigravity를 재시작합니다.

### 방법 B. 원격 GitHub MCP 서버 (권장)

전역 파일 `~/.gemini/config/mcp_config.json`에 아래를 추가합니다. `YOUR_GITHUB_PAT`를 실제 토큰으로 바꿉니다.

```json
{
  "mcpServers": {
    "github": {
      "serverUrl": "https://api.githubcopilot.com/mcp/",
      "headers": {
        "Authorization": "Bearer YOUR_GITHUB_PAT"
      }
    }
  }
}
```

참고:

- Antigravity는 원격 서버에 `serverUrl` 또는 MCP 표준 키 `url`을 받습니다.
- 원격 연결은 Streamable HTTP만 지원합니다. legacy HTTP+SSE는 사용하지 않습니다.
- 워크스페이스 파일 `.agents/mcp_config.json`에는 URL만 두고, 토큰은 전역 설정에 두는 편이 안전합니다.

워크스페이스 예시 (토큰 없음):

```json
{
  "mcpServers": {
    "github": {
      "serverUrl": "https://api.githubcopilot.com/mcp/"
    }
  }
}
```

이 경우 인증 헤더 또는 OAuth는 전역 설정이나 Antigravity의 Authenticate 흐름으로 보완합니다.

### 방법 C. 로컬 Docker 서버

Docker가 설치되어 있고 원격 서버를 쓰기 어려울 때만 사용합니다.

OAuth:

```json
{
  "mcpServers": {
    "github": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "-p",
        "127.0.0.1:8085:8085",
        "-e",
        "GITHUB_OAUTH_CALLBACK_PORT",
        "ghcr.io/github/github-mcp-server"
      ],
      "env": {
        "GITHUB_OAUTH_CALLBACK_PORT": "8085"
      }
    }
  }
}
```

PAT:

```json
{
  "mcpServers": {
    "github": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "-e",
        "GITHUB_PERSONAL_ACCESS_TOKEN",
        "ghcr.io/github/github-mcp-server"
      ],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "YOUR_GITHUB_PAT"
      }
    }
  }
}
```

### 연결 확인

1. `…` → **MCP Servers**에서 `github`와 도구 목록이 보이는지 확인합니다.
2. 에이전트에게 `jeihunK/Co-work`의 열린 Issue를 조회해 보라고 요청합니다.
3. 목록이 비어 있으면 JSON 문법, PAT 만료, 파일 경로(`~/.gemini/config/mcp_config.json`)를 확인한 뒤 IDE를 재시작합니다.

Antigravity CLI를 쓰는 경우 프로젝트 루트에서 `agy`를 실행하고 `/mcp`로 `github` 연결을 확인할 수 있습니다.

---

## 2. OpenAI Codex CLI

Codex CLI와 IDE 확장은 `~/.codex/config.toml`을 공유합니다. Windows 경로: `%USERPROFILE%\.codex\config.toml`

### 방법 A. CLI로 원격 서버 추가 (PAT)

토큰 값은 설정 파일에 직접 쓰지 않고, 환경 변수 이름만 저장합니다.

```bash
export GITHUB_PAT_TOKEN=YOUR_GITHUB_PAT
codex mcp add github --url https://api.githubcopilot.com/mcp/ --bearer-token-env-var GITHUB_PAT_TOKEN
```

Codex를 실행하는 셸에 `GITHUB_PAT_TOKEN`이 export되어 있어야 합니다. IDE 확장에서 실행한다면 그 프로세스도 같은 환경 변수를 볼 수 있어야 합니다.

같은 설정을 `~/.codex/config.toml`에 직접 적어도 됩니다.

```toml
[mcp_servers.github]
url = "https://api.githubcopilot.com/mcp/"
bearer_token_env_var = "GITHUB_PAT_TOKEN"
```

쓰기 작업 전에 확인을 받으려면 아래를 추가할 수 있습니다.

```toml
[mcp_servers.github]
url = "https://api.githubcopilot.com/mcp/"
bearer_token_env_var = "GITHUB_PAT_TOKEN"
default_tools_approval_mode = "writes"
```

### 방법 B. OAuth 로그인

PAT 없이 브라우저 로그인을 쓰려면:

```bash
codex mcp add github --url https://api.githubcopilot.com/mcp/
codex mcp login github
```

브라우저가 없는 환경에서는 `codex mcp login github --no-browser`를 사용합니다.

### 방법 C. 로컬 Docker 서버

```toml
[mcp_servers.github]
command = "docker"
args = ["run", "-i", "--rm", "-p", "127.0.0.1:8085:8085", "-e", "GITHUB_OAUTH_CALLBACK_PORT", "ghcr.io/github/github-mcp-server"]
env = { GITHUB_OAUTH_CALLBACK_PORT = "8085" }
```

### 연결 확인

```bash
codex mcp list
```

Codex TUI에서는 `/mcp`를 입력합니다. 이어서 아래처럼 요청해 확인합니다.

```text
List open issues in jeihunK/Co-work
```

문제가 있으면 테이블 이름이 `[mcp_servers.github]`인지, URL 끝에 `/mcp/`가 있는지, 토큰 scope가 충분한지 확인합니다.

프로젝트 전용 설정이 필요하면 `.codex/config.toml`을 쓸 수 있습니다. Codex는 신뢰한(trusted) 프로젝트에서만 이 파일을 읽습니다. 개인 PAT는 사용자 전역 `~/.codex/config.toml`에 두는 것을 권장합니다.

---

## 3. 선택 사항: Codex 자동 PR 리뷰 켜기

저장소에는 [`.github/workflows/codex-review.yml`](../.github/workflows/codex-review.yml)이 들어 있습니다. 기본값은 **꺼짐**입니다.

워크플로는 아래 조건이 모두 맞을 때만 실행됩니다.

```yaml
if: vars.ENABLE_CODEX_REVIEW == 'true'
```

따라서 변수와 시크릿을 넣기 전에는 job이 skip되고, `OPENAI_API_KEY`가 없어도 CI가 실패하지 않습니다.

### 켜는 순서

1. GitHub 저장소에서 **Settings → Secrets and variables → Actions**로 이동합니다.
2. **Secrets** 탭에서 `OPENAI_API_KEY`를 추가합니다. 값은 OpenAI API key입니다.
3. **Variables** 탭에서 `ENABLE_CODEX_REVIEW=true` 변수를 추가합니다.
4. Pull Request를 열거나 업데이트합니다. 또는 **Actions → Codex PR Review → Run workflow**에서 PR 번호를 넣고 수동 실행합니다.

끄려면 `ENABLE_CODEX_REVIEW`를 `false`로 바꾸거나 변수를 삭제합니다.

### 동작 요약

- 트리거: `pull_request` (`opened`, `synchronize`, `reopened`, `ready_for_review`) 및 `workflow_dispatch`
- 리뷰 엔진: `openai/codex-action@v1`
- 결과: Codex 리뷰를 해당 PR 코멘트로 남깁니다.
- 자동 리뷰는 보조 수단입니다. 머지 전에는 소유자 또는 다른 에이전트의 확인이 필요합니다.

변수를 `true`로 켠 뒤 `OPENAI_API_KEY`가 없으면, 그때는 워크플로가 실패하며 시크릿을 추가하라는 메시지를 남깁니다.

---

## 4. 보안 체크리스트

- [ ] PAT와 API key를 저장소에 커밋하지 않았다.
- [ ] Antigravity 토큰은 전역 `~/.gemini/config/mcp_config.json`에만 두었다.
- [ ] Codex 토큰은 `GITHUB_PAT_TOKEN` 환경 변수로만 전달한다.
- [ ] `OPENAI_API_KEY`는 GitHub Actions secret에만 저장했다.
- [ ] 사용하지 않는 토큰은 폐기하고, 노출이 의심되면 즉시 재발급한다.

---

## 참고 링크

- Antigravity MCP: https://antigravity.google/docs/mcp/
- GitHub MCP Server: https://github.com/github/github-mcp-server
- Antigravity 설치 가이드: https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-antigravity.md
- Codex 설치 가이드: https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-codex.md
- Codex MCP: https://developers.openai.com/codex/mcp
- Codex GitHub Action: https://github.com/openai/codex-action
