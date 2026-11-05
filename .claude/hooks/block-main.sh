#!/usr/bin/env bash
# Hindert Claude daran, direkt auf main zu committen oder zu pushen.
# Das ist eine Leitplanke, kein Sicherheitsmechanismus: Die Regel auf GitHub bleibt die eigentliche Absicherung.
input=$(cat)
if command -v jq >/dev/null 2>&1; then
  cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // ""')
  cwd=$(printf '%s' "$input" | jq -r '.cwd // ""')
else
  cmd=$input
  cwd=""
fi
[ -n "$cwd" ] && cd "$cwd" 2>/dev/null
branch=$(git branch --show-current 2>/dev/null)

git_re='(^|[;&|[:space:]])git([[:space:]]+-[^;&|]*)?[[:space:]]+'
blocked=""
if printf '%s' "$cmd" | grep -Eq "${git_re}commit([[:space:]]|$)" && [ "$branch" = "main" ]; then
  blocked="Commit auf main"
fi
if printf '%s' "$cmd" | grep -Eq "${git_re}push([[:space:]]|$)"; then
  if [ "$branch" = "main" ] || printf '%s' "$cmd" | grep -Eq '[[:space:]:/+]main([[:space:]]|$)'; then
    blocked="Push auf main"
  fi
fi

if [ -n "$blocked" ]; then
  echo "$blocked ist gesperrt. Arbeite in einem eigenen Branch und öffne einen PR." >&2
  exit 2
fi
exit 0
