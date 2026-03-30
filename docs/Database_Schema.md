# Database Schema Design

## Overview
The database for the Healthcare Chat App MVP will use PostgreSQL. We'll design the schema to be scalable while keeping the MVP scope in mind.

## Tables

### 1. users
Stores both patient and doctor users with a role distinction.

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('patient', 'doctor', 'admin')),
    phone_number VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

### 2. patient_profiles
Stores additional information specific to patients.

```sql
CREATE TABLE patient_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date_of_birth DATE,
    gender VARCHAR(20),
    address TEXT,
    medical_history TEXT,
    allergies TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_user_id UNIQUE (user_id)
);

CREATE INDEX idx_patient_profiles_user_id ON patient_profiles(user_id);
```

### 3. doctor_profiles
Stores additional information specific to doctors.

```sql
CREATE TABLE doctor_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    specialty VARCHAR(100),
    license_number VARCHAR(100),
    bio TEXT,
    availability_hours JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_user_id UNIQUE (user_id)
);

CREATE INDEX idx_doctor_profiles_user_id ON doctor_profiles(user_id);
```

### 4. chat_sessions
Stores chat session metadata.

```sql
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255),
    status VARCHAR(20) CHECK (status IN ('active', 'completed', 'archived')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_chat_sessions_patient_id ON chat_sessions(patient_id);
CREATE INDEX idx_chat_sessions_status ON chat_sessions(status);
```

### 5. chat_messages
Stores individual messages within a chat session.

```sql
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chat_session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    sender_type VARCHAR(10) NOT NULL CHECK (sender_type IN ('user', 'ai')),
    message_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_chat_session_id ON chat_messages(chat_session_id);
```

### 6. symptom_summaries
Stores AI-generated summaries of patient symptoms.

```sql
CREATE TABLE symptom_summaries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chat_session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    summary_text TEXT NOT NULL,
    severity_level VARCHAR(20) CHECK (severity_level IN ('low', 'medium', 'high', 'urgent')),
    doctor_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_chat_session_id UNIQUE (chat_session_id)
);

CREATE INDEX idx_symptom_summaries_chat_session_id ON symptom_summaries(chat_session_id);
CREATE INDEX idx_symptom_summaries_severity_level ON symptom_summaries(severity_level);
```

### 7. appointments
Stores appointment information.

```sql
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    chat_session_id UUID REFERENCES chat_sessions(id) ON DELETE SET NULL,
    appointment_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 30,
    status VARCHAR(20) CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor_id ON appointments(doctor_id);
CREATE INDEX idx_appointments_appointment_datetime ON appointments(appointment_datetime);
CREATE INDEX idx_appointments_status ON appointments(status);
```

### 8. doctor_availability
Stores doctor availability for appointment booking.

```sql
CREATE TABLE doctor_availability (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_doctor_time_slot UNIQUE (doctor_id, day_of_week, start_time, end_time)
);

CREATE INDEX idx_doctor_availability_doctor_id ON doctor_availability(doctor_id);
CREATE INDEX idx_doctor_availability_day_of_week ON doctor_availability(day_of_week);
```

## Entity Relationship Diagram (ERD) Description

- **Users** - Central table containing both patient and doctor accounts
- **Patient Profiles** - One-to-one relationship with users (where role = 'patient')
- **Doctor Profiles** - One-to-one relationship with users (where role = 'doctor')
- **Chat Sessions** - One-to-many relationship with patients
- **Chat Messages** - One-to-many relationship with chat sessions
- **Symptom Summaries** - One-to-one relationship with chat sessions
- **Appointments** - Many-to-many relationship between patients and doctors
- **Doctor Availability** - One-to-many relationship with doctors

## Notes on Schema Design

1. **Extensibility**: The schema is designed to allow for future extensions (like adding more user types or profile information).
2. **Performance**: Indexes are created on frequently queried fields.
3. **Data Integrity**: Foreign key constraints ensure referential integrity.
4. **MVP Scope**: The schema focuses on the core functionality described in the MVP requirements.

## Security Considerations

1. **Passwords**: Only hashed passwords are stored.
2. **Data Protection**: Sensitive medical information should be encrypted at rest.
3. **Access Control**: Row-level security policies will be implemented to restrict access to data.

## Future Enhancements (Post-MVP)

1. **Notifications table**: For storing push notification settings and history.
2. **Medical records**: More comprehensive storage for patient medical history.
3. **Billing information**: Payment details and transaction history.
4. **Analytics data**: For tracking usage patterns and improving the application. 