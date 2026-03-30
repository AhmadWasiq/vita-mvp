#!/bin/bash

# Navigate to API directory
cd "$(dirname "$0")"

# Install dependencies
echo "Installing dependencies..."
npm install

# Create database directory if it doesn't exist
mkdir -p data

# Check if .env file exists, create if not
if [ ! -f .env ]; then
  echo "Creating .env file..."
  cat > .env << EOF
DB_TYPE=sqlite
JWT_SECRET=your_jwt_secret_key_here
PORT=5000
OPENAI_API_KEY=your_openai_key_here
EOF
  echo ".env file created"
fi

# Create and initialize the database
echo "Setting up database..."
node scripts/init-db.js

# Create a test user if needed
echo "Creating test user..."
node scripts/create-test-user.js

# Create a doctor user for the web app
echo "Creating doctor user..."
node scripts/create-doctor-user.js

# Seed doctor availability data
echo "Setting up doctor availability..."
node scripts/seed-doctor-availability.js

# Start the server
echo "Setup complete! Starting the server..."
npm run dev 