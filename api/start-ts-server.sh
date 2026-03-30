#!/bin/bash

echo "==== Vita Healthcare API Server ===="
echo "Stopping any existing Node.js servers..."
pkill -f "node server.js" || true
pkill -f "node dist/index.js" || true

echo "Compiling TypeScript..."
npx tsc

echo "Starting TypeScript server on port 5000..."
node dist/index.js

# Keep the terminal open if an error occurs
read -p "Press Enter to exit..." 