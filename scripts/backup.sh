#!/bin/bash
# Nightly copy of everything couples and guests give us: leads, builder drafts, orders, RSVPs, photos, songs and voice messages.
# Runs on the VPS from /etc/cron.d/wedding-invite-co-backup and keeps the newest 14 copies, readable by root only.
# Each copy is checked before the oldest one goes, so a failed night never costs an older good copy.
# To put one back: see "Backing up leads" in README.md.
set -euo pipefail
umask 077

APP=wedding-invite-co
DEST=/opt/backups/wedding-invite-co/nightly
KEEP=14

STAMP=$(date -u +%F_%H%M%S)
TMP="$DEST/.part-$STAMP"
mkdir -p "$DEST"
mkdir "$TMP"
trap 'rm -rf "$TMP"; docker exec "$APP" rm -f /app/data/.nightly.db 2>/dev/null || true' EXIT

# SQLite's own backup, so the copy is complete even while people are using the site
docker exec "$APP" node -e "require('better-sqlite3')('/app/data/leads.db').backup('/app/data/.nightly.db').then(()=>process.exit(0),e=>{console.error(e.message);process.exit(1)})"
docker cp -q "$APP:/app/data/.nightly.db" "$TMP/leads.db"
[ "$(sqlite3 "$TMP/leads.db" 'PRAGMA integrity_check;')" = ok ] || { echo "$STAMP FAILED: the database copy didn't pass its check"; exit 1; }

docker exec "$APP" sh -c 'cd /app/data && tar -czf - $(ls -d photos music voices 2>/dev/null)' > "$TMP/files.tar.gz"
tar -tzf "$TMP/files.tar.gz" > /dev/null
cp /opt/wedding-invite-co/.env "$TMP/env"
(cd "$TMP" && sha256sum leads.db files.tar.gz env > SHA256SUMS)

mv "$TMP" "$DEST/$STAMP"
ls -1d "$DEST"/20??-??-??_?????? | sort -r | tail -n +$((KEEP + 1)) | xargs -r rm -rf --
echo "$STAMP ok $(du -sh "$DEST/$STAMP" | cut -f1), $(ls -1d "$DEST"/20??-??-??_?????? | wc -l) kept"
