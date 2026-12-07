#!/usr/bin/env bash
# Writecraft installer for Linux.
# Supports Debian-based (Ubuntu, Debian, Parrot, Mint) and Fedora-based
# (Fedora, RHEL, CentOS Stream, Rocky, Alma).
#
# Usage:
#   bash <(curl -fsSL https://raw.githubusercontent.com/BRlayer/Writecraft/main/scripts/install.sh)
# Or, from a cloned repo:
#   bash scripts/install.sh

set -euo pipefail

REPO_URL="https://github.com/BRlayer/Writecraft.git"
INSTALL_DIR="${WRITECRAFT_DIR:-$HOME/Writecraft}"

echo "==> Writecraft installer (Linux)"

# Detect package manager.
if command -v apt >/dev/null 2>&1; then
  PKG_MANAGER="apt"
elif command -v dnf >/dev/null 2>&1; then
  PKG_MANAGER="dnf"
elif command -v yum >/dev/null 2>&1; then
  PKG_MANAGER="yum"
else
  echo "ERROR: Unsupported distribution. This script supports apt, dnf or yum." >&2
  exit 1
fi

echo "==> Detected package manager: $PKG_MANAGER"

# 1. System prerequisites.
case "$PKG_MANAGER" in
  apt)
    sudo apt update
    sudo apt install -y curl git build-essential
    ;;
  dnf)
    sudo dnf install -y curl git gcc make
    ;;
  yum)
    sudo yum install -y curl git gcc make
    ;;
esac

# 2. Node.js (only if missing).
if ! command -v node >/dev/null 2>&1; then
  echo "==> Installing Node.js 20 LTS..."
  case "$PKG_MANAGER" in
    apt)
      curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
      sudo apt install -y nodejs
      ;;
    dnf)
      sudo dnf install -y nodejs npm
      ;;
    yum)
      sudo yum install -y nodejs npm
      ;;
  esac
else
  echo "==> Node.js already installed: $(node --version)"
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "ERROR: npm not found after Node.js install." >&2
  exit 1
fi

# 3. uv (only if missing).
if ! command -v uv >/dev/null 2>&1; then
  echo "==> Installing uv..."
  curl -LsSf https://astral.sh/uv/install.sh | sh
  # shellcheck disable=SC1091
  source "$HOME/.local/bin/env"
fi

# 4. Clone or update.
if [ -d "$INSTALL_DIR/.git" ]; then
  echo "==> Updating existing install at $INSTALL_DIR..."
  cd "$INSTALL_DIR"
  git pull --ff-only
else
  echo "==> Cloning Writecraft into $INSTALL_DIR..."
  git clone "$REPO_URL" "$INSTALL_DIR"
  cd "$INSTALL_DIR"
fi

# 5. Backend.
echo "==> Installing Python 3.13 and backend dependencies..."
uv python install 3.13
uv sync

# 6. Frontend.
echo "==> Installing frontend dependencies..."
cd frontend
npm install
echo "==> Building frontend..."
npm run build
cd ..

# 7. Desktop launcher (Linux only; skip on WSL/headless).
DESKTOP_DIR="$HOME/.local/share/applications"
if [ -d "$HOME/.local/share" ]; then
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
  echo "==> Created launcher: $DESKTOP_FILE"
fi

echo ""
echo "==> Done."
echo ""
echo "To start Writecraft:"
echo "  cd $INSTALL_DIR && uv run uvicorn main:app --host 127.0.0.1 --port 8000"
echo ""
echo "Then open http://127.0.0.1:8000"
echo "Or use the 'Writecraft' launcher in your application menu."