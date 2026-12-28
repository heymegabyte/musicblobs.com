#!/usr/bin/env bash
# Mirror the musicblobs media buckets from Google Cloud Storage -> Cloudflare R2.
# DURABLE BACKUP so a future GCP billing lapse can never again threaten the catalog.
#
# PRECONDITION: GCP billing on project `music-blobs` must be RESTORED first
#   (objects are 403 while billing is closed). This script GUARDS on that and
#   refuses to run until the source actually serves bytes.
#
# Source objects are public-read (the app streamed them anonymously for years);
# the mirror reads them anonymously and writes to the private R2 backup bucket.
set -uo pipefail

if [ -f "$HOME/.claude/hooks/style.sh" ]; then
  # shellcheck disable=SC1091
  source "$HOME/.claude/hooks/style.sh"
fi
command -v emdash_header  >/dev/null 2>&1 || emdash_header()  { printf '\n==== %s ====\n' "$*"; }
command -v emdash_success >/dev/null 2>&1 || emdash_success() { printf '  [OK] %s\n' "$*"; }
command -v emdash_error   >/dev/null 2>&1 || emdash_error()   { printf '  [FAIL] %s\n' "$*" >&2; }
command -v emdash_info    >/dev/null 2>&1 || emdash_info()    { printf '  %s\n' "$*"; }

REAL_UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36"
SRC_BUCKETS=("audio.musicblobs.com" "hd-art.musicblobs.com" "og.musicblobs.com" "music-blobs.appspot.com")
R2_BUCKET="musicblobs-media-backup"

emdash_header "GCS -> R2 media mirror"

# --- 1. GUARD: billing must be restored (source must serve bytes) ---
probe_key="$(curl -sS --max-time 25 -H "User-Agent: $REAL_UA" "https://audio.musicblobs.com/?max-keys=1" 2>/dev/null \
  | python3 -c 'import sys,re;m=re.search(r"<Key>(.*?)</Key>",sys.stdin.read(),re.S);print(m.group(1) if m else "")')"
probe_enc="$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1],safe=""))' "$probe_key")"
probe_code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 30 -H "User-Agent: $REAL_UA" -H 'Range: bytes=0-15' "https://audio.musicblobs.com/${probe_enc}" 2>/dev/null)"
if [ "$probe_code" != "200" ] && [ "$probe_code" != "206" ]; then
  emdash_error "Source returns $probe_code — GCP billing not restored yet. Aborting (nothing to copy)."
  emdash_info  "Restore billing on project music-blobs, confirm with scripts/restore/verify-buckets.sh, then re-run."
  exit 2
fi
emdash_success "Source serving ($probe_code) — billing restored, proceeding."

# --- 2. Ensure rclone ---
if ! command -v rclone >/dev/null 2>&1; then
  emdash_info "Installing rclone..."
  if command -v brew >/dev/null 2>&1; then brew install rclone; else
    emdash_error "rclone missing and brew unavailable — install rclone and re-run."; exit 1
  fi
fi

# --- 3. Remote config via env (no config file; no secrets on disk) ---
export RCLONE_CONFIG_GCS_TYPE="google cloud storage"
export RCLONE_CONFIG_GCS_ANONYMOUS=true
export RCLONE_CONFIG_GCS_NO_CHECK_BUCKET=true

export RCLONE_CONFIG_R2_TYPE=s3
export RCLONE_CONFIG_R2_PROVIDER=Cloudflare
export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$(get-secret R2_ACCESS_KEY_ID)"
export RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$(get-secret R2_SECRET_ACCESS_KEY)"
export RCLONE_CONFIG_R2_ENDPOINT="https://$(get-secret CLOUDFLARE_ACCOUNT_ID).r2.cloudflarestorage.com"
export RCLONE_CONFIG_R2_ACL=private
export RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true

# --- 4. Copy each bucket into a prefix of the R2 backup bucket ---
rc=0
for b in "${SRC_BUCKETS[@]}"; do
  emdash_info "Mirroring $b -> R2:${R2_BUCKET}/${b}/ ..."
  if rclone copy "GCS:${b}" "R2:${R2_BUCKET}/${b}" \
        --transfers=16 --checkers=32 --fast-list --s3-chunk-size=64M \
        --retries=5 --low-level-retries=10 --stats=30s --stats-one-line; then
    src_n="$(rclone lsf "GCS:${b}" --files-only 2>/dev/null | wc -l | tr -d ' ')"
    dst_n="$(rclone lsf "R2:${R2_BUCKET}/${b}" --files-only 2>/dev/null | wc -l | tr -d ' ')"
    if [ "$src_n" = "$dst_n" ] && [ "$src_n" != "0" ]; then
      emdash_success "$b — mirrored $dst_n/$src_n objects"
    else
      emdash_error "$b — count mismatch src=$src_n dst=$dst_n (re-run to converge)"; rc=1
    fi
  else
    emdash_error "$b — rclone copy failed"; rc=1
  fi
done

[ "$rc" -eq 0 ] && emdash_success "Mirror complete — catalog safe in R2:${R2_BUCKET}." \
               || emdash_info "Mirror finished with issues — re-run (rclone copy is resumable/idempotent)."
exit "$rc"
