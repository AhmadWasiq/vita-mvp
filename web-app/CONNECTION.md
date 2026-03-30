# Connecting Web App to Vita Backend

This document explains how to connect the doctor web app to the backend API.

## Setup Backend First

1. Navigate to the API directory and run the setup script:
   ```bash
   cd api
   ./setup-backend.sh
   ```
   
   Alternatively, you can run:
   ```bash
   cd api
   npm install
   npm run build
   npm start
   ```

2. This will:
   - Install all dependencies
   - Create the database and tables
   - Create a doctor user (doctor@example.com / doctor123)
   - Create doctor availability data
   - Start the TypeScript server on port 5000

## Run Web App

1. In a new terminal, navigate to the web app directory:
   ```bash
   cd web-app
   npm install
   npm run dev
   ```

2. The web app will start on port 3000 by default.

## Login to Web App

1. Open your browser and navigate to `http://localhost:3000`
2. You'll be redirected to the login page
3. Use these credentials:
   - Email: `doctor@example.com`
   - Password: `doctor123`

## Using the Doctor Interface

1. **Dashboard**
   - See overview of patients, appointments, and recent activity

2. **Appointments**
   - View all upcoming, past, and cancelled appointments
   - Appointments from the mobile app will appear here

3. **Availability**
   - Set your available hours for patient appointments
   - Changes here will affect what time slots patients can book

4. **Patients**
   - View all patients in the system
   - Review patient details and history

## Troubleshooting

- If API connection fails:
  1. Make sure the TypeScript API server is running on port 5000 (`npm start` in the api directory)
  2. Check that the web app is using the correct API URL in `.env` or `src/lib/api.ts`
  3. Verify network settings to ensure the services can communicate
  4. Check the server logs for any specific error messages

- If login fails:
  1. Run the backend setup script again
  2. Try the default credentials: doctor@example.com / doctor123
  3. Check browser console for API errors 