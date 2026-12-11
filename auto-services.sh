#!/data/data/com.termux/files/usr/bin/bash
set -u

PROJECT_DIR="$HOME/khidmati"
WA_LOG="$HOME/wa-server.log"
CF_LOG="$HOME/cloudflared.log"

has_internet() {
  ping -c 1 -W 2 1.1.1.1 >/dev/null 2>&1 || ping -c 1 -W 2 8.8.8.8 >/dev/null 2>&1
}

start_services() {
  cd "$PROJECT_DIR" || return
  if ! pgrep -f "node wa-server.js" >/dev/null 2>&1; then
    nohup node wa-server.js >"$WA_LOG" 2>&1 &
    sleep 2
  fi
  if ! pgrep -f "cloudflared tunnel --url http://127.0.0.1:3001" >/dev/null 2>&1; then
    nohup cloudflared tunnel --url http://127.0.0.1:3001 >"$CF_LOG" 2>&1 &
    sleep 3
  fi
}

stop_services() {
  pkill -f "cloudflared tunnel --url http://127.0.0.1:3001" >/dev/null 2>&1 || true
  pkill -f "node wa-server.js" >/dev/null 2>&1 || true
}

while true; do
  if has_internet; then
    start_services
  else
    stop_services
  fi
  sleep 10
done
