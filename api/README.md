# Vita Healthcare API

The backend API for the Vita Healthcare application. This service handles authentication, chat sessions, symptom analysis, and appointment scheduling.

## Recent Improvements

The API has undergone several improvements to enhance maintainability, standardize code patterns, and improve error handling:

1. **Centralized Logging System**
   - Added a structured logging utility with support for different log levels
   - Replaced direct console.log calls with the new logger
   - Configurable via environment variables (LOG_LEVEL, LOG_REQUESTS)

2. **Standardized Data Storage**
   - Created a unified storage interface to abstract data persistence
   - Implemented a file-based storage implementation
   - Provides a foundation for future database integration

3. **Improved Error Handling**
   - Added standardized error types and status codes
   - Created utility functions for common error scenarios
   - Centralized error response formatting

4. **Consolidated Test Framework**
   - Combined multiple test scripts into a unified approach
   - Created reusable test utilities
   - Simplified running tests for different components

5. **Enhanced API Documentation**
   - Added Swagger/OpenAPI documentation for all endpoints
   - Included detailed schema definitions and examples
   - Made documentation interactive via Swagger UI at /api/docs

6. **Improved Medical Entity Extraction**
   - Added a medical terminology utility for standardizing patient-reported symptoms
   - Enhanced symptom analysis with medical term mapping
   - Improved JSON parsing and error handling in AI responses
   - Provided more structured and reliable symptom data

7. **Enhanced Patient Communication**
   - Updated system prompts to produce more concise, empathic responses
   - Limited AI responses to 1-2 short sentences per message
   - Implemented single-question approach to avoid overwhelming patients
   - Added adaptive response complexity based on detected reading level
   - Improved conversation flow with warmer, more reassuring tone

## Project Structure

```
api/
├── src/
│   ├── config/       # Configuration settings
│   ├── controllers/  # Request handlers
│   ├── middleware/   # Express middleware
│   ├── models/       # Data models
│   ├── routes/       # API routes
│   ├── services/     # Business logic
│   ├── utils/        # Utility functions
│   └── index.ts      # Application entry point
├── tests/            # Test scripts
└── data/             # Data storage (created at runtime)
```

## Getting Started

### Prerequisites

- Node.js 16+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>

# Navigate to the API directory
cd vita-healthcare/api

# Install dependencies
npm install
```

### Environment Variables

Create a `.env` file in the root directory with the following variables:

```
PORT=5000
NODE_ENV=development
JWT_SECRET=your_jwt_secret
DATA_DIR=./data
LOG_LEVEL=debug  # debug, info, warn, error
LOG_REQUESTS=true
```

### Running the API

```bash
# Development mode
npm run dev

# Production mode
npm start
```

## Testing

See the [tests/README.md](tests/README.md) file for detailed information about the test framework.

```bash
# Run all tests
npm test

# Run specific tests
node tests/test-api.js [test-name]
```

## API Documentation

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Authenticate a user and get a token

### Chat Sessions

- `GET /api/chats` - Get all chat sessions for the authenticated user
- `POST /api/chats` - Create a new chat session
- `GET /api/chats/:id` - Get a specific chat session
- `POST /api/chats/:id/messages` - Send a message in a chat session

### Symptom Analysis

- `POST /api/chats/analyze-symptoms` - Analyze the severity of symptoms

### Appointments

- `GET /api/appointments` - Get all appointments for the authenticated user
- `POST /api/appointments` - Create a new appointment
- `GET /api/appointments/available-slots` - Get available appointment slots

## Contributing

Please read the contributing guidelines before submitting pull requests.

## License

This project is licensed under the MIT License. 