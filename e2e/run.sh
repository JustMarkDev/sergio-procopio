#!/usr/bin/env bash
# End-to-end smoke test through Ardia, the user's own Chromium browser.
#
# It starts the Astro dev server when it isn't already running, opens one
# background tab with `ardia browse open`, runs e2e/ardia/smoke.js in that tab
# and closes only that tab again (also on failure).
#
# Requirements: bun, curl, and the Ardia CLI (`ardia`). Run it on macOS:
#
#   bun run test:e2e
#
# Optional environment:
#   E2E_PORT=4321                  port for the local dev server
#   E2E_BASE_URL=http://...        test an already running server instead
#   E2E_SESSION=sergio-e2e-local   name of the Ardia browse session
#   ARDIA_BIN=/path/to/ardia       use another ardia executable

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PORT="${E2E_PORT:-4321}"
BASE_URL="${E2E_BASE_URL:-http://127.0.0.1:${PORT}}"
BASE_URL="${BASE_URL%/}"
SESSION="${E2E_SESSION:-sergio-e2e-$$}"
ARDIA_BIN="${ARDIA_BIN:-ardia}"

if ! command -v "$ARDIA_BIN" >/dev/null 2>&1; then
  echo "✗ The ardia CLI was not found. Install Ardia and its Command Line plugin first." >&2
  echo "  https://ardia.dev/cli/" >&2
  exit 2
fi

if ! command -v bun >/dev/null 2>&1; then
  echo "✗ bun was not found. Install it from https://bun.sh/ and retry." >&2
  exit 2
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "✗ curl is required to wait for the dev server." >&2
  exit 2
fi

SERVER_PID=""
TAB_ID=""
TAB_OPENED=""
SERVER_LOG="$(mktemp "${TMPDIR:-/tmp}/sergio-e2e-dev.XXXXXX")"

cleanup() {
  local status=$?
  trap - EXIT INT TERM

  if [ -n "$TAB_ID" ]; then
    echo "→ Closing test tab [$TAB_ID]"
    AGENT_BROWSER_SESSION="$SESSION" "$ARDIA_BIN" browse tab close "$TAB_ID" >/dev/null 2>&1 || true
  elif [ -n "$TAB_OPENED" ]; then
    # `open` succeeded but its tab id could not be parsed: the dedicated session's
    # current tab is the one that was just opened, so close only that one.
    echo "→ Closing the test tab opened by this run"
    AGENT_BROWSER_SESSION="$SESSION" "$ARDIA_BIN" browse tab close >/dev/null 2>&1 || true
  fi

  if [ -n "$SERVER_PID" ]; then
    kill "$SERVER_PID" >/dev/null 2>&1 || true
    if command -v lsof >/dev/null 2>&1; then
      local listeners
      listeners="$(lsof -ti "tcp:${PORT}" -sTCP:LISTEN 2>/dev/null || true)"
      if [ -n "$listeners" ]; then
        # The Astro process can be a child of the bun script; stop the listener too.
        # shellcheck disable=SC2086
        kill $listeners >/dev/null 2>&1 || true
      fi
    fi
    wait "$SERVER_PID" >/dev/null 2>&1 || true
  fi

  rm -f "$SERVER_LOG"
  exit "$status"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

server_is_up() {
  curl -fsS --max-time 2 -H "Accept: text/html" "$BASE_URL/" >/dev/null 2>&1
}

if server_is_up; then
  echo "→ Reusing the server already running at $BASE_URL"
else
  if [ -n "${E2E_BASE_URL:-}" ]; then
    echo "✗ E2E_BASE_URL is set to $BASE_URL but nothing is answering there." >&2
    exit 1
  fi

  echo "→ Starting the Astro dev server on $BASE_URL"
  bun run dev -- --host 127.0.0.1 --port "$PORT" >"$SERVER_LOG" 2>&1 &
  SERVER_PID=$!

  READY=""
  for _ in $(seq 1 120); do
    if server_is_up; then
      READY=1
      break
    fi
    if ! kill -0 "$SERVER_PID" >/dev/null 2>&1; then
      break
    fi
    sleep 0.5
  done

  if [ -z "$READY" ]; then
    echo "✗ The dev server did not become ready at $BASE_URL" >&2
    tail -n 40 "$SERVER_LOG" >&2 || true
    exit 1
  fi
fi

export AGENT_BROWSER_SESSION="$SESSION"

echo "→ Opening $BASE_URL/ in a new Ardia test tab (session $SESSION)"
if ! OPEN_JSON="$("$ARDIA_BIN" browse open "$BASE_URL/" --json)"; then
  echo "✗ ardia browse open failed." >&2
  exit 1
fi
TAB_OPENED=1

TAB_ID="$(
  printf '%s' "$OPEN_JSON" | bun -e '
    const raw = await Bun.stdin.text();
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      process.exit(1);
    }
    if (!parsed.success || !parsed.data || !parsed.data.tabId) process.exit(1);
    process.stdout.write(parsed.data.tabId);
  '
)" || true

if [ -z "$TAB_ID" ]; then
  echo "✗ Could not read data.tabId from ardia browse open --json:" >&2
  printf '%s\n' "$OPEN_JSON" >&2
  echo "  A stale session may already own a tab. Retry with a fresh E2E_SESSION." >&2
  exit 1
fi

echo "→ Running e2e/ardia/smoke.js in tab [$TAB_ID]"
if ! "$ARDIA_BIN" browse script e2e/ardia/smoke.js --timeout 120s; then
  echo "✗ Ardia E2E smoke test failed; tab [$TAB_ID] will be closed." >&2
  exit 1
fi

# Close explicitly on success; the EXIT trap covers failures.
AGENT_BROWSER_SESSION="$SESSION" "$ARDIA_BIN" browse tab close "$TAB_ID" >/dev/null
TAB_ID=""
TAB_OPENED=""

echo "✓ Ardia E2E smoke test passed."
