#!/bin/bash

# Setup script for Vita Healthcare API
echo "=========================================="
echo "  Vita Healthcare API Setup"
echo "=========================================="

# Check if database exists
if [ ! -f "./db.sqlite" ]; then
  echo "[1/5] Initializing database..."
  node scripts/init-db.js
else
  echo "[1/5] Database already exists. Skipping initialization."
fi

# Create doctor user if it doesn't exist
echo "[2/5] Creating doctor user..."
node scripts/create-doctor-user.js

# Create test patient user
echo "[3/5] Creating test patient user..."
node scripts/create-test-user.js

# Seed doctor availability
echo "[4/5] Setting up doctor availability..."
node scripts/seed-doctor-availability.js

# Start the server
echo "[5/5] Starting the API server..."
echo "=========================================="
echo "API server is starting..."
echo "You can now run the mobile and web apps."
echo "=========================================="
echo "Login with the credentials you registered."
echo "=========================================="

# Start the server
node server.js 