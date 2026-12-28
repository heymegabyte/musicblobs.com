#!/usr/bin/env bash
# Verify the musicblobs GCS media buckets actually serve object bytes (not a billing 403).
# RED today (billing closed -> 403 UserProjectAccountProblem); GREEN once billing is restored.
# Self-contained: pulls the first real key from each bucket's public listing and GETs it.
set -uo pipefail

# --- terminal styling (gum-backed when present, plain fallback otherwise) ---
if [ -f "$HOME/.claude/hooks/style.sh" ]; then
  # shellcheck disable=SC1091
  source "$HOME/.claude/hooks/style.sh"
fi
command -v emdash_header >/dev/null 2>&1 || emdash_header() { printf '\n==== %s ====\n' "$*"; }
command -v emdash_success >/dev/null 2>&1 || emdash_success() { printf '  [OK] %s\n' "$*"; }
command -v emdash_error   >/dev/null 2>&1 || emdash_error()   { printf '  [FAIL] %s\n' "$*" >&2; }
command -v emdash_info    >/dev/null 2>&1 || emdash_info()    { printf '  %s\n' "$*"; }

REAL_UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36"
BUCKETS=("audio.musicblobs.com" "hd-art.musicblobs.com" "og.musicblobs.com")
fail=0

emdash_header "musicblobs media bucket verification"

for bucket in "${BUCKETS[@]}"; do
  # first real object key from the (billing-independent) public listing
  key="$(curl -sS --max-time 25 -H "User-Agent: $REAL_UA" "https://${bucket}/?max-keys=1" 2>/dev/null \
        | python3 -c 'import sys,re
m=re.search(r"<Key>(.*?)</Key>", sys.stdin.read(), re.S)
print(m.group(1) if m else "")' )"

  if [ -z "$key" ]; then
    emdash_error "$bucket — listing returned no objects (bucket empty or unreachable)"
    fail=1; continue
  fi

  # percent-encode EVERY byte of the literal key (literal % -> %25, space -> %20, etc.)
  enc="$(python3 -c 'import sys,urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' "$key")"
  read -r code ctype < <(curl -sS -o /dev/null \
      -w "%{http_code} %{content_type}" --max-time 30 \
      -H "User-Agent: $REAL_UA" -H "Range: bytes=0-1023" \
      "https://${bucket}/${enc}" 2>/dev/null)

  short="$(printf '%.48s' "$key")"
  if [ "$code" = "200" ] || [ "$code" = "206" ]; then
    emdash_success "$bucket — $code ($ctype) — serving: $short"
  elif [ "$code" = "403" ]; then
    emdash_error "$bucket — 403 (billing closed / access denied) — object exists but NOT served: $short"
    fail=1
  else
    emdash_error "$bucket — unexpected $code ($ctype) — $short"
    fail=1
  fi
done

if [ "$fail" -eq 0 ]; then
  emdash_success "ALL BUCKETS SERVING — musicblobs media is live."
else
  emdash_info "Still RED — restore billing on project music-blobs, then re-run this script."
fi
exit "$fail"
