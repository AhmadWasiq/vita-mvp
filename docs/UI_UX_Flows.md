# UI/UX Flows for Healthcare Chat App MVP

## Patient App Flow (iOS)

### 1. Authentication Flow
- **Splash Screen** → **Welcome Screen** → **Login/Register Screen**
- **Registration Process**: Name, Email, Password, Basic Medical Info (Age, Gender, Allergies, Chronic Conditions)
- **Login Process**: Email + Password

### 2. Main Navigation Flow
- **Home/Dashboard** → **Chat** → **Appointments** → **Profile**
- Bottom tab navigation for easy access to main sections

### 3. Chat Flow
- **Chat List** (Previous conversations) → **New Chat** → **Symptom Collection** → **Summary**
- **Chatbot Interaction**: Structured series of questions about symptoms
- **Appointment Suggestion**: If needed, chatbot suggests booking an appointment

### 4. Appointment Booking Flow
- **Available Slots View** → **Select Time** → **Confirmation**
- **Calendar View**: Shows available appointment slots
- **Appointment Details**: Doctor name, time, date, purpose

### 5. Profile Management Flow
- **View Profile** → **Edit Profile** → **Save Changes**
- **Medical Information**: Basic health history, allergies, etc.

## Doctor Web App Flow

### 1. Authentication Flow
- **Login Page** → **Dashboard**
- **Login Process**: Email + Password (No self-registration - doctors are added by admin)

### 2. Main Dashboard Flow
- **Patient List** → **Patient Details** → **Chat History** → **Appointment Calendar**
- Side navigation for accessing different sections

### 3. Patient Review Flow
- **Patient List** → **Select Patient** → **View Summarized Symptoms** → **Chat History**
- **Action Options**: Schedule appointment, send message, review medical history

### 4. Appointment Management Flow
- **Calendar View** → **Day View** → **Appointment Details**
- **Set Availability**: Block/unblock time slots
- **Appointment Actions**: Confirm, reschedule, cancel

## Microinteractions & Animations

### Patient App (iOS)
- Typing indicators in chat
- Slide transitions between screens
- Pulse animations for active elements
- Lottie animations for chat message status
- Skeleton loaders for data loading states

### Doctor Web App
- Hover effects on interactive elements
- Slide-in panels for patient details
- Smooth transitions between views
- Subtle animations for state changes
- Loading indicators for data fetching 