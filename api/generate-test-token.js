const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '.env') });

// Get the JWT secret from environment variables
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  console.error('Error: JWT_SECRET environment variable is not set.');
  process.exit(1);
}

// Create payload for doctor user
const payload = {
  id: 'test-doctor-id',
  email: 'doctor@example.com',
  role: 'doctor',
  firstName: 'Test',
  lastName: 'Doctor'
};

// Generate token with the same expiry as the API uses
const token = jwt.sign(payload, jwtSecret, { 
  expiresIn: process.env.JWT_EXPIRES_IN || '30d' 
});

// Print the token
console.log("\nGenerated Token:\n");
console.log(token);
console.log("\nUse this token in your web app's Quick Login function.\n"); 