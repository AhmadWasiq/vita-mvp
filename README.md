# Vita MVP

AI-powered healthcare communication platform that connects patients with doctors through intelligent symptom assessment.

## Tech Stack

- **API:** Node.js, Express, SQLite, JWT auth, OpenAI
- **Mobile App:** React Native (Expo)
- **Web Dashboard:** Next.js

## Features

- Conversational AI symptom collection with follow-up questions
- Structured medical data extraction for doctor review
- Severity assessment and triage recommendations
- Appointment scheduling with doctor availability management
- Real-time sync between mobile app and doctor dashboard

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- OpenAI API key

### API Server

```bash
cd api
cp .env.example .env   # fill in JWT_SECRET and OPENAI_API_KEY
npm install
npm run dev
```

### Mobile App

```bash
cd mobile-app
cp .env.example .env   # set EXPO_PUBLIC_API_URL to your server's address
npm install
npx expo start
```

### Web Dashboard

```bash
cd web-app
npm install
npm run dev
```

## Environment Variables

See `.env.example` files in `api/` and `mobile-app/` for required configuration. Copy `.env.example` to `.env` and add your own API keys.

Never commit `.env` files. All secrets must be set via environment variables.

## License

MIT
