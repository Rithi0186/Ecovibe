#!/usr/bin/env bash
# EcoVibe 2.0 - Frontend Dev Server Launcher
set -e
cd "$(dirname "$0")"

# Source nvm if available
if [ -s "$HOME/.nvm/nvm.sh" ]; then
    export NVM_DIR="$HOME/.nvm"
    \. "$NVM_DIR/nvm.sh"
    nvm use 22 2>/dev/null || nvm use 2>/dev/null || true
fi

echo "🌿 Running with $(node -v) (npm $(npm -v))"
npm run dev

