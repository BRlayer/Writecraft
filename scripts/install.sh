#!/usr/bin/env bash
# Writecraft installer for Linux (Ubuntu / Debian / Parrot).
# Usage:
#   bash <(curl -fsSL https://raw.githubusercontent.com/BRlayer/Writecraft/main/scripts/install.sh)
# Or, from a cloned repo:
#   bash scripts/install.sh

set -euo pipefail

REPO_URL="https://github.com/BRlayer/Writecraft.git"
INSTALL_DIR="${WRITECRAFT_DIR:-$HOME/Writecraft}"

echo "==> Writecraft installer (Linux)"

# 1. Check prerequisites.
need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "ERROR: '$1' is required but not installed." >&2
    echo "Install it with: sudo apt install -y $1" >&2
    exit 1
  }
}

need curl
need git
need node
need npm

# 2. Install uv if missing.
if ! command -v uv >/dev/null 2>&1; then
  echo "==> Installing uv..."
  curl -LsSf https://astral.sh/uv/install.sh | sh
  # shellcheck disable=SC1091
  source "$HOME/.local/bin/env"
fi

# 3. Clone or update the repo.
if [ -d "$INSTALL_DIR/.git" ]; then
  echo "==> Updating existing install at $INSTALL_DIR..."
  cd "$INSTALL_DIR"
  git pull --ff-only
else
  echo "==> Cloning Writecraft into $INSTALL_DIR..."
  git clone "$REPO_URL" "$INSTALL_DIR"
  cd "$INSTALL_DIR"
fi

# 4. Install backend deps and Python 3.13.
echo "==> Installing Python 3.13 and backend dependencies..."
uv python install 3.13
uv sync

# 5. Install and build frontend.
echo "==> Installing frontend dependencies..."
cd frontend
npm install
echo "==> Building frontend..."
npm run build
cd ..

# 6. Create a .desktop launcher.
DESKTOP_DIR="$HOME/.local/share/applications"
mkdir -p "$DESKTOP_DIR"
DESKTOP_FILE="$DESKTOP_DIR/writecraft.desktop"
cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Type=Application
Name=Writecraft
Comment=Local-first writing environment
Exec=bash -c "cd $INSTALL_DIR && uv run uvicorn main:app --host 127.0.0.1 --port 8000 & sleep 2 && xdg-open http://127.0.0.1:8000"
Icon=utilities-terminal
Terminal=false
Categories=Office;WordProcessor;
EOF
chmod +x "$DESKTOP_FILE"

echo ""
echo "==> Done."
echo ""
echo "To start Writecraft:"
echo "  cd $INSTALL_DIR && uv run uvicorn main:app --host 127.0.0.1 --port 8000"
echo ""
echo "Then open http://127.0.0.1:8000"
echo "Or use the 'Writecraft' launcher in your application menu."