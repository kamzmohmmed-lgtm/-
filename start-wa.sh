#!/data/data/com.termux/files/usr/bin/bash
set -e
cd ~/khidmati
if [ -f .env ]; then set -a; . ./.env; set +a; fi
SB_URL="${VITE_SUPABASE_URL:-$SUPABASE_URL}"
SB_KEY="${VITE_SUPABASE_ANON_KEY:-$SUPABASE_ANON_KEY}"

node wa-server.js > /tmp/wa-server.log 2>&1 &
WA_PID=$!
trap 'kill "$WA_PID" 2>/dev/null || true' EXIT INT TERM

sleep 2
curl -s http://127.0.0.1:3001/status || true
echo ""

CF_LOG="/tmp/cloudflared.log"
: > "$CF_LOG"
cloudflared tunnel --url http://127.0.0.1:3001 > "$CF_LOG" 2>&1 &
CF_PID=$!

LAST_URL=""
for _ in $(seq 1 40); do
  FOUND=$(grep -oE 'https://[a-zA-Z0-9.-]+\.trycloudflare\.com' "$CF_LOG" 2>/dev/null | head -n 1 || true)
  if [ -n "$FOUND" ] && [ "$FOUND" != "$LAST_URL" ]; then
    LAST_URL="$FOUND"
    echo "TUNNEL_URL: $LAST_URL"
    node - "$SB_URL" "$SB_KEY" "$LAST_URL" <<'NODE'
import { createClient } from "@supabase/supabase-js";
const [, , sbUrl, sbKey, u] = process.argv;
const sb = createClient(sbUrl, sbKey);
const cleanUrl = u.trim().replace(/\/+$/, "");
const payload = { url: cleanUrl, updated_at: new Date().toISOString() };
const { data: rows } = await sb.from("app_records_v2").select("record_id").eq("collection_name", "wa_config").limit(1);
if (rows && rows[0]?.record_id) {
  await sb.from("app_records_v2").update({ data: payload, is_shared: true, updated_at: payload.updated_at }).eq("record_id", rows[0].record_id);
  console.log("SUPABASE_TUNNEL_UPDATED:", cleanUrl);
} else {
  await sb.from("app_records_v2").insert({ collection_name: "wa_config", data: payload, is_shared: true });
  console.log("SUPABASE_TUNNEL_INSERTED:", cleanUrl);
}
NODE
  fi
  sleep 1
done
wait "$CF_PID"
