#!/usr/bin/env sh
# SMART EXAM MASTER — localhost serverni ishga tushirish (PWA va oflayn kesh uchun)
cd "$(dirname "$0")"
PORT="${1:-8080}"
echo "SMART EXAM MASTER: http://localhost:$PORT  (to'xtatish: Ctrl+C)"
if command -v python3 >/dev/null 2>&1; then exec python3 -m http.server "$PORT" --bind 127.0.0.1
elif command -v python >/dev/null 2>&1; then exec python -m http.server "$PORT" --bind 127.0.0.1
elif command -v node >/dev/null 2>&1; then exec node tools/serve.js "$PORT"
else echo "Python yoki Node.js topilmadi. index.html faylini brauzerda to'g'ridan-to'g'ri oching."; fi
