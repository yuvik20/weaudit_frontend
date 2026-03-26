#!/bin/bash

# Exit immediately on any error
set -e

# Load NVM (non-interactive shell fix)
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
nvm use 22.10.0

echo "📦 Node version: $(node -v)"

# Define paths
PROJECT_DIR="/opt/wewin/WeAudit-FrontEnd"
TMP_DIR="/tmp/WeAudit-FrontEnd"
#BACKUP_DIR="/opt/wewin/backup/WeAudit-FrontEnd-$(date +%Y%m%d_%H%M%S)"

# Create backup
#echo "🗃️  Backing up current project to $BACKUP_DIR"
#mkdir -p "$(dirname "$BACKUP_DIR")"
#cp -r "$PROJECT_DIR" "$BACKUP_DIR"

# Navigate to the project directory
cd "$PROJECT_DIR"

npm install

# Build the application
echo "📁 Building application in $PROJECT_DIR"
npm run build
echo "✅ Build complete."

# Cleanup temporary build directory if it exists
if [ -d "$TMP_DIR" ]; then
  echo "🧹 Removing temporary build directory $TMP_DIR"
  rm -rf "$TMP_DIR"
fi

# Restart PM2 process
#echo "🛑 Stopping old PM2 process if it exists..."
#pm2 delete "We-Win_Audit" || true

#echo "🚀 Starting new PM2 process..."
#pm2 start npm --name "We-Win_Audit" -- run dev
#echo "✅ Application started successfully."
