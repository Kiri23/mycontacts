#!/usr/bin/env bash
#
# A wizard walks a human through a manual procedure, step by step.
#
# Everything above the "STAGES" marker is the wizard library: do not hand-edit
# it. Author the per-step stages below the marker.

set -euo pipefail

# ──────────────────────────────────────────────────────────────────────────
# Wizard library: delightful, consistent UX, identical across every wizard.
# ──────────────────────────────────────────────────────────────────────────

if [[ -t 1 ]] && command -v tput >/dev/null 2>&1 && [[ "$(tput colors 2>/dev/null || echo 0)" -ge 8 ]]; then
  BOLD=$(tput bold); DIM=$(tput dim); RESET=$(tput sgr0)
  BLUE=$(tput setaf 4); GREEN=$(tput setaf 2); YELLOW=$(tput setaf 3); RED=$(tput setaf 1)
else
  BOLD=""; DIM=""; RESET=""; BLUE=""; GREEN=""; YELLOW=""; RED=""
fi

# Author sets this at the top of the stages section.
TOTAL_STAGES=0

_STAGE_INDEX=0
ENV_FILE="${ENV_FILE:-.env}"
WRITTEN_ENV=()    # KEYs written to ENV_FILE this run
WRITTEN_SECRET=() # secret NAMEs set this run
SKIPPED=()        # things we couldn't do (e.g. gh missing)

# _clear wipes the terminal so only the current step is on screen. No-op when
# output isn't a terminal, so piped logs stay readable.
_clear() {
  [[ -t 1 ]] || return 0
  if command -v tput >/dev/null 2>&1; then tput clear; else printf '\033[2J\033[3J\033[H'; fi
}

# banner "Title" shows the opening frame: what this wizard does.
banner() {
  _clear
  printf '\n%s%s  %s%s\n' "$BOLD" "$BLUE" "$1" "$RESET"
  printf '%s  %s stages%s\n\n' "$DIM" "$TOTAL_STAGES" "$RESET"
  printf '%s  You drive the terminal; this wizard tells you exactly what to do and\n' "$DIM"
  printf '  Stop any time with Ctrl-C and re-run\n'
  printf '  later, since it remembers values already saved.%s\n' "$RESET"
  pause "Ready to start?"
}

# stage "Name" clears the screen, then announces a stage and shows progress.
# Clearing keeps only the current step on screen.
stage() {
  _clear
  _STAGE_INDEX=$((_STAGE_INDEX + 1))
  printf '\n%s%s▸ Stage %s/%s · %s%s\n' \
    "$BOLD" "$BLUE" "$_STAGE_INDEX" "$TOTAL_STAGES" "$1" "$RESET"
}

# say "..." prints a plain instruction line.
say()  { printf '  %s\n' "$1"; }
# step "..." is a numbered-feeling action the human takes in the browser.
step() { printf '  %s•%s %s\n' "$BLUE" "$RESET" "$1"; }
note() { printf '  %s%s%s\n' "$DIM" "$1" "$RESET"; }
warn() { printf '  %s⚠ %s%s\n' "$YELLOW" "$1" "$RESET"; }

# open_url URL opens it in the human's browser, cross-platform incl. WSL.
open_url() {
  local url="$1"
  printf '  %s↗ opening%s %s\n' "$GREEN" "$RESET" "$url"
  { if   command -v wslview     >/dev/null 2>&1; then wslview "$url"
    elif command -v explorer.exe >/dev/null 2>&1; then explorer.exe "$url"
    elif command -v xdg-open    >/dev/null 2>&1; then xdg-open "$url"
    elif command -v open        >/dev/null 2>&1; then open "$url"
    else warn "couldn't open a browser; visit it manually: $url"; fi
  } >/dev/null 2>&1 || warn "couldn't open a browser, so visit it manually: $url"
}

# pause "msg" waits for the human to confirm they've done the manual part.
pause() {
  printf '  %s%s%s ' "$DIM" "${1:-Press Enter to continue}" "$RESET"
  read -r _ || true
}

# confirm "question" is a y/N gate; returns success on yes.
confirm() {
  local reply=""
  printf '  %s? %s [y/N] ' "$YELLOW" "$1"
  read -r reply || true
  [[ "$reply" =~ ^[Yy] ]]
}

# _existing KEY: current value of KEY in ENV_FILE, if any.
_existing() {
  [[ -f "$ENV_FILE" ]] || return 1
  local line; line=$(grep -E "^${1}=" "$ENV_FILE" | tail -n1) || return 1
  printf '%s' "${line#*=}"
}

# ask KEY "Prompt" reads a value into $KEY. Offers the existing .env value as
# a default on re-runs (Enter keeps it). Visible input (non-secret).
ask() {
  local key="$1" prompt="$2" current input
  current=$(_existing "$key" || true)
  if [[ -n "$current" ]]; then
    printf '  %s%s%s %s[Enter keeps current]%s ' "$BOLD" "$prompt" "$RESET" "$DIM" "$RESET"
  else
    printf '  %s%s%s ' "$BOLD" "$prompt" "$RESET"
  fi
  read -r input || true
  [[ -z "$input" && -n "$current" ]] && input="$current"
  printf -v "$key" '%s' "$input"
}

# ask_secret KEY "Prompt" is like ask, but input is hidden.
ask_secret() {
  local key="$1" prompt="$2" current input
  current=$(_existing "$key" || true)
  if [[ -n "$current" ]]; then
    printf '  %s%s%s %s[Enter keeps current]%s ' "$BOLD" "$prompt" "$RESET" "$DIM" "$RESET"
  else
    printf '  %s%s%s ' "$BOLD" "$prompt" "$RESET"
  fi
  read -rs input || true
  printf '\n'
  [[ -z "$input" && -n "$current" ]] && input="$current"
  printf -v "$key" '%s' "$input"
}

# write_env KEY VALUE upserts KEY=VALUE into ENV_FILE (creates it; replaces
# any existing line). Idempotent.
write_env() {
  local key="$1" value="$2" tmp
  touch "$ENV_FILE"
  tmp=$(mktemp)
  grep -vE "^${key}=" "$ENV_FILE" > "$tmp" || true
  printf '%s=%s\n' "$key" "$value" >> "$tmp"
  mv "$tmp" "$ENV_FILE"
  WRITTEN_ENV+=("$key")
  printf '  %s✓ wrote%s %s → %s\n' "$GREEN" "$RESET" "$key" "$ENV_FILE"
}

# set_secret NAME VALUE sets a GitHub Actions repo secret via gh. Falls back
# to a warning (and records it) if gh is unavailable or unauthenticated.
set_secret() {
  local name="$1" value="$2"
  if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
    if printf '%s' "$value" | gh secret set "$name" >/dev/null 2>&1; then
      WRITTEN_SECRET+=("$name")
      printf '  %s✓ set%s GitHub secret %s\n' "$GREEN" "$RESET" "$name"
      return
    fi
  fi
  SKIPPED+=("GitHub secret $name (set it manually: gh secret set $name)")
  warn "skipped GitHub secret $name: gh not ready; set it later"
}

# set_var NAME VALUE sets a GitHub Actions repo variable (non-secret).
set_var() {
  local name="$1" value="$2"
  if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
    if gh variable set "$name" --body "$value" >/dev/null 2>&1; then
      printf '  %s✓ set%s GitHub variable %s\n' "$GREEN" "$RESET" "$name"
      return
    fi
  fi
  SKIPPED+=("GitHub variable $name")
  warn "skipped GitHub variable $name, gh not ready; set it later"
}

# finish clears, then shows a closing summary of everything configured.
finish() {
  _clear
  printf '\n%s%s  ✓ Setup complete%s\n' "$BOLD" "$GREEN" "$RESET"
  (( ${#WRITTEN_ENV[@]} ))    && note "wrote ${#WRITTEN_ENV[@]} value(s) to $ENV_FILE: ${WRITTEN_ENV[*]}"
  (( ${#WRITTEN_SECRET[@]} )) && note "set ${#WRITTEN_SECRET[@]} GitHub secret(s): ${WRITTEN_SECRET[*]}"
  if (( ${#SKIPPED[@]} )); then
    printf '\n'; warn "still to do by hand:"
    for s in "${SKIPPED[@]}"; do note "  - $s"; done
  fi
  printf '\n'
}

# ──────────────────────────────────────────────────────────────────────────
# STAGES: author this section. One stage() per step the human takes.
# Replace the example below. Set TOTAL_STAGES to match the stages you write.
# ──────────────────────────────────────────────────────────────────────────

TOTAL_STAGES=6

REPO_URL="https://github.com/Kiri23/mycontacts.git"
CLONE_DIR="mycontacts"
JUST_DIR="$HOME/.local/bin"
WEB_URL="http://localhost:4200"
ORIGINAL_PATH="$PATH"

if [[ "${1:-}" == "-y" ]]; then
  exec < <(yes)
fi

banner "myContacts: run it on your machine"

stage "Prerequisites"
MISSING=()
command -v git >/dev/null 2>&1 || MISSING+=("git")
command -v docker >/dev/null 2>&1 || MISSING+=("docker")
if (( ${#MISSING[@]} )); then
  warn "Missing: ${MISSING[*]}"
  say "Install Docker Desktop and git, then run this again."
  say "On Windows, run everything from a WSL2 terminal."
  open_url "https://docs.docker.com/get-started/get-docker/"
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  warn "Docker is installed but not running, or your user can't reach it."
  say "Start Docker Desktop (or the docker service) and run this again."
  exit 1
fi
COMPOSE_VERSION=$(docker compose version --short 2>/dev/null || echo "0.0")
COMPOSE_VERSION="${COMPOSE_VERSION#v}"
IFS=. read -r COMPOSE_MAJOR COMPOSE_MINOR _ <<< "$COMPOSE_VERSION"
if (( COMPOSE_MAJOR < 2 || (COMPOSE_MAJOR == 2 && ${COMPOSE_MINOR%%[^0-9]*} < 20) )); then
  warn "Docker Compose $COMPOSE_VERSION is too old; this repo needs 2.20 or newer."
  say "Update Docker, then run this again."
  exit 1
fi
say "✓ git, Docker, and Docker Compose $COMPOSE_VERSION"
pause

stage "just (command runner)"
if command -v just >/dev/null 2>&1; then
  say "✓ just is already installed: $(just --version)"
else
  say "Every command in this repo is a recipe run with just: https://github.com/casey/just"
  if confirm "Install just into $JUST_DIR?"; then
    mkdir -p "$JUST_DIR"
    curl -fsSL https://just.systems/install.sh | bash -s -- --to "$JUST_DIR"
    export PATH="$JUST_DIR:$PATH"
    say "✓ installed $(just --version)"
    if [[ ":$ORIGINAL_PATH:" != *":$JUST_DIR:"* ]]; then
      SKIPPED+=("add $JUST_DIR to your PATH so just works in new terminals")
    fi
  else
    warn "just is required to run this repo."
    exit 1
  fi
fi
pause

stage "Get the code"
if [[ -f compose.dev.yaml && -f justfile ]]; then
  say "✓ already inside the repo: $(pwd)"
elif [[ -d "$CLONE_DIR/.git" ]]; then
  cd "$CLONE_DIR"
  say "✓ using the existing clone in ./$CLONE_DIR"
elif confirm "Clone $REPO_URL into ./$CLONE_DIR?"; then
  git clone "$REPO_URL" "$CLONE_DIR"
  cd "$CLONE_DIR"
  say "✓ cloned into ./$CLONE_DIR"
else
  warn "Nothing to run without the code."
  exit 1
fi
pause

stage "Local settings (.env)"
if [[ -f .env ]]; then
  say "✓ .env already exists; leaving it as is."
else
  cp .env.example .env
  say "✓ created .env from .env.example"
  note "Local-only values: SQL Server runs in a container here, no real secrets."
fi
pause

stage "Start the app"
say "Starts SQL Server, the API, and the Angular dev server in containers."
note "The first run downloads images and runs npm install, so it takes a few minutes."
if ! confirm "Run just up dev now?"; then
  SKIPPED+=("start the app: just up dev")
  finish
  exit 0
fi
just up dev
say "Waiting for the app at $WEB_URL ..."
READY=""
for _ in $(seq 1 120); do
  if [[ "$(curl -s -o /dev/null -w '%{http_code}' "$WEB_URL/health/ready" || true)" == "200" ]]; then
    READY="yes"
    break
  fi
  sleep 5
done
if [[ -z "$READY" ]]; then
  warn "The app didn't come up within 10 minutes."
  say "Check the logs with: just logs dev"
  exit 1
fi
say "✓ the app is up at $WEB_URL"
pause

stage "Verify"
say "Runs the end-to-end suite in a headless Chromium against $WEB_URL."
warn "It resets the local database to the 10 seed contacts."
if confirm "Run just e2e now?"; then
  if just e2e; then
    say "✓ all e2e tests passed"
  else
    SKIPPED+=("some e2e tests failed: re-run just e2e and read the output")
  fi
else
  SKIPPED+=("verify: just e2e")
fi
pause

say "Loading the 10 seed contacts ..."
if just reset dev; then
  say "✓ the database has the 10 seed contacts"
else
  SKIPPED+=("load the seed contacts: just reset")
fi

finish
say "Open $WEB_URL and log in with any username."
say "Stop it with: just down dev"
printf '\n'
