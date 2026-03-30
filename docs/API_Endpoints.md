# API Endpoints Documentation

## Base URL
`https://api.healthchatapp.com/v1` (example production URL)

## Authentication

All API endpoints except for authentication-related endpoints require JWT authentication.

Authentication Header: `Authorization: Bearer {token}`

## Endpoints

### Authentication

#### `POST /auth/register`
Register a new user (patient only).

**Request Body:**
```json
{
  "email": "patient@example.com",
  "password": "securepassword",
  "firstName": "John",
  "lastName": "Doe",
  "role": "patient",
  "phoneNumber": "+1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": "uuid",
    "email": "patient@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "patient"
  },
  "token": "jwt-token"
}
```

#### `POST /auth/login`
Login for existing users.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "patient"
  },
  "token": "jwt-token"
}
```

### User Profiles

#### `GET /users/me`
Get current user profile.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "patient",
    "phoneNumber": "+1234567890",
    "profile": {
      "dateOfBirth": "1990-01-01",
      "gender": "male",
      "address": "123 Main St",
      "medicalHistory": "No significant medical history",
      "allergies": "None"
    }
  }
}
```

#### `PUT /users/me`
Update current user profile.

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "phoneNumber": "+1234567890",
  "profile": {
    "dateOfBirth": "1990-01-01",
    "gender": "male",
    "address": "123 Main St",
    "medicalHistory": "No significant medical history",
    "allergies": "None"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "phoneNumber": "+1234567890",
    "profile": {
      "dateOfBirth": "1990-01-01",
      "gender": "male",
      "address": "123 Main St",
      "medicalHistory": "No significant medical history",
      "allergies": "None"
    }
  }
}
```

### Chat Sessions

#### `GET /chat/sessions`
Get all chat sessions for the current user.

**Query Parameters:**
- `status` (optional): Filter by status (active, completed, archived)
- `limit` (optional): Number of sessions to return
- `offset` (optional): Pagination offset

**Response:**
```json
{
  "success": true,
  "data": {
    "sessions": [
      {
        "id": "uuid",
        "title": "Headache Consultation",
        "status": "active",
        "createdAt": "2023-07-01T12:00:00Z",
        "updatedAt": "2023-07-01T12:30:00Z"
      },
      {
        "id": "uuid",
        "title": "Fever Symptoms",
        "status": "completed",
        "createdAt": "2023-06-15T10:00:00Z",
        "updatedAt": "2023-06-15T10:45:00Z"
      }
    ],
    "total": 2
  }
}
```

#### `POST /chat/sessions`
Create a new chat session.

**Request Body:**
```json
{
  "title": "Headache Consultation"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Chat session created",
  "data": {
    "id": "uuid",
    "title": "Headache Consultation",
    "status": "active",
    "createdAt": "2023-07-01T12:00:00Z",
    "updatedAt": "2023-07-01T12:00:00Z"
  }
}
```

#### `GET /chat/sessions/:id`
Get a specific chat session with messages.

**Response:**
```json
{
  "success": true,
  "data": {
    "session": {
      "id": "uuid",
      "title": "Headache Consultation",
      "status": "active",
      "createdAt": "2023-07-01T12:00:00Z",
      "updatedAt": "2023-07-01T12:30:00Z"
    },
    "messages": [
      {
        "id": "uuid",
        "senderType": "ai",
        "messageText": "Hello! How can I help you today?",
        "createdAt": "2023-07-01T12:00:10Z"
      },
      {
        "id": "uuid",
        "senderType": "user",
        "messageText": "I've been having a severe headache for two days.",
        "createdAt": "2023-07-01T12:01:00Z"
      }
    ],
    "summary": {
      "id": "uuid",
      "summaryText": "Patient reports severe headache persisting for two days.",
      "severityLevel": "medium",
      "doctorNotes": null,
      "createdAt": "2023-07-01T12:05:00Z",
      "updatedAt": "2023-07-01T12:05:00Z"
    }
  }
}
```

#### `POST /chat/sessions/:id/messages`
Send a message in a chat session.

**Request Body:**
```json
{
  "messageText": "I've been having a severe headache for two days."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": {
      "id": "uuid",
      "senderType": "user",
      "messageText": "I've been having a severe headache for two days.",
      "createdAt": "2023-07-01T12:01:00Z"
    },
    "aiResponse": {
      "id": "uuid",
      "senderType": "ai",
      "messageText": "I'm sorry to hear that. Can you describe the pain? Is it on one side of your head or both sides?",
      "createdAt": "2023-07-01T12:01:05Z"
    }
  }
}
```

#### `PUT /chat/sessions/:id`
Update a chat session (e.g., change status, title).

**Request Body:**
```json
{
  "status": "completed",
  "title": "Migraine Consultation"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Chat session updated",
  "data": {
    "id": "uuid",
    "title": "Migraine Consultation",
    "status": "completed",
    "createdAt": "2023-07-01T12:00:00Z",
    "updatedAt": "2023-07-01T13:00:00Z"
  }
}
```

### Appointment Management

#### `GET /appointments`
Get all appointments for the current user.

**Query Parameters:**
- `status` (optional): Filter by status (scheduled, completed, cancelled, rescheduled)
- `startDate` (optional): Filter by start date
- `endDate` (optional): Filter by end date
- `limit` (optional): Number of appointments to return
- `offset` (optional): Pagination offset

**Response:**
```json
{
  "success": true,
  "data": {
    "appointments": [
      {
        "id": "uuid",
        "patientId": "uuid",
        "doctorId": "uuid",
        "doctor": {
          "firstName": "Dr. Jane",
          "lastName": "Smith",
          "specialty": "General Medicine"
        },
        "appointmentDatetime": "2023-07-15T14:00:00Z",
        "durationMinutes": 30,
        "status": "scheduled",
        "notes": "Follow-up for headache",
        "createdAt": "2023-07-01T13:00:00Z",
        "updatedAt": "2023-07-01T13:00:00Z"
      }
    ],
    "total": 1
  }
}
```

#### `POST /appointments`
Create a new appointment.

**Request Body:**
```json
{
  "doctorId": "uuid",
  "appointmentDatetime": "2023-07-15T14:00:00Z",
  "durationMinutes": 30,
  "notes": "Follow-up for headache",
  "chatSessionId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Appointment scheduled successfully",
  "data": {
    "id": "uuid",
    "patientId": "uuid",
    "doctorId": "uuid",
    "doctor": {
      "firstName": "Dr. Jane",
      "lastName": "Smith",
      "specialty": "General Medicine"
    },
    "appointmentDatetime": "2023-07-15T14:00:00Z",
    "durationMinutes": 30,
    "status": "scheduled",
    "notes": "Follow-up for headache",
    "createdAt": "2023-07-01T13:00:00Z",
    "updatedAt": "2023-07-01T13:00:00Z"
  }
}
```

#### `GET /appointments/:id`
Get a specific appointment.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "patientId": "uuid",
    "doctorId": "uuid",
    "patient": {
      "firstName": "John",
      "lastName": "Doe"
    },
    "doctor": {
      "firstName": "Dr. Jane",
      "lastName": "Smith",
      "specialty": "General Medicine"
    },
    "appointmentDatetime": "2023-07-15T14:00:00Z",
    "durationMinutes": 30,
    "status": "scheduled",
    "notes": "Follow-up for headache",
    "chatSession": {
      "id": "uuid",
      "title": "Headache Consultation",
      "summary": {
        "summaryText": "Patient reports severe headache persisting for two days.",
        "severityLevel": "medium"
      }
    },
    "createdAt": "2023-07-01T13:00:00Z",
    "updatedAt": "2023-07-01T13:00:00Z"
  }
}
```

#### `PUT /appointments/:id`
Update an appointment (reschedule, cancel, etc.).

**Request Body:**
```json
{
  "status": "rescheduled",
  "appointmentDatetime": "2023-07-16T10:00:00Z",
  "notes": "Rescheduled due to doctor availability"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Appointment updated successfully",
  "data": {
    "id": "uuid",
    "patientId": "uuid",
    "doctorId": "uuid",
    "appointmentDatetime": "2023-07-16T10:00:00Z",
    "durationMinutes": 30,
    "status": "rescheduled",
    "notes": "Rescheduled due to doctor availability",
    "createdAt": "2023-07-01T13:00:00Z",
    "updatedAt": "2023-07-01T14:00:00Z"
  }
}
```

### Doctor Availability

#### `GET /doctors/:id/availability`
Get a doctor's availability.

**Query Parameters:**
- `startDate` (optional): Start date for availability search
- `endDate` (optional): End date for availability search

**Response:**
```json
{
  "success": true,
  "data": {
    "availability": [
      {
        "date": "2023-07-15",
        "slots": [
          {
            "startTime": "09:00:00",
            "endTime": "09:30:00",
            "available": true
          },
          {
            "startTime": "09:30:00",
            "endTime": "10:00:00",
            "available": true
          },
          {
            "startTime": "10:00:00",
            "endTime": "10:30:00",
            "available": false
          }
        ]
      },
      {
        "date": "2023-07-16",
        "slots": [
          {
            "startTime": "09:00:00",
            "endTime": "09:30:00",
            "available": true
          },
          {
            "startTime": "09:30:00",
            "endTime": "10:00:00",
            "available": true
          }
        ]
      }
    ]
  }
}
```

#### `GET /doctors`
Get a list of available doctors.

**Query Parameters:**
- `specialty` (optional): Filter by specialty

**Response:**
```json
{
  "success": true,
  "data": {
    "doctors": [
      {
        "id": "uuid",
        "firstName": "Dr. Jane",
        "lastName": "Smith",
        "specialty": "General Medicine",
        "bio": "Experienced general practitioner with 10 years of experience."
      },
      {
        "id": "uuid",
        "firstName": "Dr. Michael",
        "lastName": "Johnson",
        "specialty": "Neurology",
        "bio": "Specialist in headaches and neurological disorders."
      }
    ],
    "total": 2
  }
}
```

## Error Handling

All endpoints return errors in the following format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {} // Optional additional error details
  }
}
```

### Common Error Codes

- `AUTHENTICATION_ERROR`: Issues with authentication
- `VALIDATION_ERROR`: Invalid request parameters
- `NOT_FOUND`: Requested resource not found
- `PERMISSION_DENIED`: User doesn't have permission to access the resource
- `SERVER_ERROR`: Unexpected server error

## Rate Limiting

API endpoints are rate-limited to prevent abuse. The current limits are:

- Authentication endpoints: 10 requests per minute
- Other endpoints: 60 requests per minute

Rate limit headers are included in all responses:

- `X-RateLimit-Limit`: Number of requests allowed in the time window
- `X-RateLimit-Remaining`: Number of requests remaining in the current window
- `X-RateLimit-Reset`: Time when the rate limit window resets (Unix timestamp) 