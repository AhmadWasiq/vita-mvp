# Vita Healthcare Mobile App

## LLM-Based Symptom Collection

This mobile app features an advanced symptom collection system powered by large language models (LLMs) that enables natural conversational interactions between patients and the AI healthcare assistant.

### Key Features

#### Natural Conversational Interface
- Users describe their symptoms in everyday language
- No need for structured forms or medical terminology
- Seamless, human-like interactions

#### Intelligent Follow-up Questions
- AI generates targeted follow-up questions based on the patient's responses
- Asks about symptom duration, severity, and other relevant details
- Adapts questions based on previous answers

#### Structured Data Extraction
- Conversations are analyzed to extract structured symptom data
- System organizes information into a standardized format for healthcare providers
- Includes symptom severity, duration, and related symptoms

#### Severity Assessment
- Automatically evaluates symptom severity (minor, moderate, or urgent)
- Identifies vital concerns requiring immediate attention
- Provides appropriate recommendations based on severity

#### Medical Recommendations
- Offers appropriate health guidance based on symptom analysis
- Provides self-care suggestions when appropriate
- Recommends when to seek professional medical care

#### Enhanced Patient Experience
- Extremely concise, single-question messages to avoid overwhelming patients
- Empathic responses that acknowledge patient concerns
- Simple language that avoids medical jargon when possible
- Focused interactions that address one topic at a time

### Technical Implementation

The symptom collection system is implemented through several key components:

1. **Conversation Handler** - Manages the back-and-forth between user and AI
2. **Symptom Collection Service** - Processes patient messages and generates appropriate responses
3. **Structured Data Extractor** - Analyzes conversations to extract and organize medical data
4. **Integration with Doctor Dashboard** - Transmits structured data to healthcare providers

## Appointment Scheduling

The app offers a traditional, form-based approach to appointment scheduling:

### Direct Appointment Scheduling

The Appointments screen provides a user-friendly interface for scheduling:

- **Calendar Interface**: Select appointment dates from a calendar view
- **Specialist Selection**: Choose from available specialists directly
- **Time Slot Booking**: Pick from available time slots
- **Appointment Management**: View, reschedule or cancel existing appointments

### Integration with Symptom Analysis

While appointments are scheduled through the dedicated Appointments screen, the system leverages symptom data collected from the AI chat:

- **Data Sharing**: Symptom information collected in the chat is shared with doctors
- **Contextual Understanding**: Doctors receive detailed symptom analysis before appointments
- **Medical Preparation**: Healthcare providers can review symptom data before meeting patients

## Usage

For patients, the interface is simple and intuitive:

1. Start a conversation by describing your symptoms
2. Respond to the AI's follow-up questions
3. Review the symptom summary when analysis is complete
4. Schedule appointments directly from the Appointments screen
5. Doctors receive your symptom information automatically

## Development Setup

```bash
# Install dependencies
npm install

# Start the development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

## Environment Configuration
Create a `.env` file at the root of the project with these variables:
```
EXPO_PUBLIC_API_URL=http://your-api-url/api
```

For local development with iOS simulator, use:
```
EXPO_PUBLIC_API_URL=http://localhost:5000/api
```

For Android emulator, use:
```
EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api
```

## Troubleshooting

### API Connectivity Issues

If you encounter issues with the chat functionality:

1. **Check API Server**: Ensure the API server is running at the URL specified in the `.env` file
2. **API Endpoints**: The app uses the following endpoints for chat functionality:
   - Create session: POST `/chats/sessions` or alternative formats like `/chat/sessions`
   - Send message: POST `/chats/messages`, `/chat/messages`, or `/chat/send`
   - Get messages: GET `/chats/sessions/{sessionId}/messages` or `/chat/messages/{sessionId}`
3. **Network Testing**: Use the NetworkTestScreen in the app to diagnose connection issues
4. **API URL Format**: Make sure the EXPO_PUBLIC_API_URL in .env includes the "/api" suffix
5. **API Test Script**: Run `node test-api.js` to test API connectivity directly
6. **Resilient Implementation**: The app now automatically tries multiple endpoint formats for each operation. Check the console logs to see which endpoints are being attempted and any error messages.
7. **Session ID Format**: The app now supports multiple session ID formats returned by the server, including when the ID is in `data.id` instead of directly in the response.

If chat functionality stops working after a server update, verify that the API endpoints match what the server expects. The app includes fallback mechanisms to handle different API endpoint formats. 