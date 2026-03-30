# Vita Healthcare Web App - Doctor Dashboard

## LLM-Based Symptom Collection Review

The doctor dashboard in the Vita Healthcare web app provides healthcare professionals with structured symptom data collected through the LLM-powered patient conversation system in the mobile app.

### Key Features for Healthcare Providers

#### Structured Symptom Data Review
- View organized, structured data extracted from patient conversations
- See symptom severity, duration, and related symptoms clearly categorized
- Review conversation history for additional context

#### Severity Classification
- Symptoms are automatically classified by severity (minor, moderate, urgent)
- Urgent cases are highlighted for immediate attention
- Filter patients by symptom severity

#### Patient Management
- View complete patient history alongside current symptoms
- Schedule follow-up appointments based on symptom severity
- Add notes and observations to patient records

#### Treatment Planning
- Use structured symptom data to inform treatment decisions
- Document treatment plans within the platform
- Track patient progress over time

### Technical Implementation

The doctor dashboard connects with the mobile app's symptom collection system through:

1. **Structured Data API** - Receives formatted symptom data from patient conversations
2. **Symptom Classification System** - Categorizes and prioritizes patient cases
3. **Patient History Integration** - Connects new symptoms with existing patient records
4. **Communication Tools** - Enables direct messaging with patients for follow-up

## Usage for Healthcare Providers

The workflow for doctors is streamlined and efficient:

1. Review the patient queue, prioritized by symptom severity
2. Select a patient to view their structured symptom data
3. Review the complete conversation history if needed
4. Document observations and treatment plans
5. Schedule follow-up appointments or send messages to the patient

## Development Setup

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

## Environment Configuration
Create a `.env.local` file at the root of the project with these variables:
```
NEXT_PUBLIC_API_URL=http://your-api-url/api
```

For local development, use:
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
``` 