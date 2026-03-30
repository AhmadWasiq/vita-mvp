# Technical Debt and Workarounds

This document tracks technical debt, workarounds, and issues that need to be addressed before moving to production.

## API Backend

### JWT Implementation Issues
- **Location**: `api/src/controllers/auth.ts`
- **Issue**: Using `@ts-ignore` to bypass TypeScript errors with JWT signing
- **Workaround**: Added @ts-ignore comments and simplified the JWT signing code
- **Proper Fix Needed**: Update to a more recent version of the jsonwebtoken library or properly type the JWT parameters

### TypeScript Configuration
- **Location**: `api/tsconfig.json`
- **Issue**: Relaxed TypeScript settings to allow the server to compile with errors
- **Workaround**: Set `noImplicitAny` to false
- **Proper Fix Needed**: Fix all TypeScript errors and restore strict type checking

### Database Configuration
- **Location**: `api/src/config/database.ts`
- **Issue**: Need to support both PostgreSQL and SQLite
- **Workaround**: Created separate schema files and added conditional logic to handle both databases
- **Proper Fix Needed**: 
  1. Use a proper ORM like TypeORM or Prisma
  2. Implement proper migrations rather than direct schema loading
  3. Standardize on a single database solution for production

## Mobile App

### API Connection
- **Location**: `mobile-app/src/services/api.ts`
- **Issue**: Hard-coded IP address for API connection
- **Workaround**: Using the development machine's IP address (192.168.1.190)
- **Proper Fix Needed**: Implement environment-specific configuration for API endpoints

### Error Handling
- **Location**: `mobile-app/src/screens/main/AIChatScreen.tsx`
- **Issue**: Basic error handling with fallback to simulated responses
- **Workaround**: Added simulated responses when API connection fails
- **Proper Fix Needed**: Implement comprehensive error handling, retry logic, and offline support

## Palmyra Med AI Integration

### API Authentication
- **Location**: `api/.env`
- **Issue**: Placeholder API key for Palmyra Med
- **Workaround**: Placeholder API key in .env file
- **Proper Fix Needed**: Set up proper API key management and secure storage

### Error Handling
- **Location**: `api/src/services/palmyraAI.ts`
- **Issue**: Basic error handling for AI requests
- **Workaround**: Simple try/catch blocks
- **Proper Fix Needed**: Implement more robust error handling, rate limiting, and fallback strategies

## AI Implementation (Updated March 14, 2025)

### Dual-LLM Architecture
- **Location**: `api/src/services/dualLLMOrchestrator.ts`
- **Status**: Implemented and working but needs refinement
- **Recent Improvements**: 
  - Fixed AI identity to consistently introduce itself as "Vita"
  - Added critical safety guidelines to prevent false claims about emergency services
  - Improved context management to maintain conversation coherence
- **Remaining Issues**:
  - Intent classification sometimes routes queries to the wrong model
  - Context window management for very long conversations
  - Occasional repetitive responses between models

### System Prompts
- **Location**: 
  - `api/src/services/palmyraAI.ts` (Medical model)
  - `api/src/services/gpt4oAI.ts` (General conversation model)
  - `api/src/services/dualLLMOrchestrator.ts` (Context management)
- **Status**: Recently updated to address identity and safety issues
- **Recent Improvements**:
  - Enhanced introduction handling to prevent redundant "Hi, I'm Vita" messages
  - Added explicit safety guidelines for emergency situations
  - Improved clarity on the AI's capabilities and limitations
- **Remaining Issues**:
  - Need to further optimize prompts for more structured medical data extraction
  - Develop better handling of follow-up questions
  - Implement more sophisticated severity assessment logic

### Emergency Feature
- **Location**: 
  - `mobile-app/src/components/EmergencyCallModal.tsx`
  - `mobile-app/src/screens/main/AIChatScreen.tsx`
- **Status**: Implemented but needs integration with AI detection
- **Improvements Needed**:
  - Connect emergency detection in AI responses to trigger the emergency modal
  - Implement proper logging of emergency situations for safety monitoring
  - Add follow-up protocols after emergency detection

## General

### Authentication
- **Issue**: Basic JWT implementation without refresh tokens
- **Workaround**: Simple JWT tokens with long expiry
- **Proper Fix Needed**: Implement proper authentication with refresh tokens, secure storage, and token rotation

### Testing
- **Issue**: No automated tests
- **Workaround**: Manual testing only
- **Proper Fix Needed**: Add unit, integration, and end-to-end tests

## Security Considerations

- Implement HTTPS for all API communications
- Add rate limiting to prevent abuse
- Improve input validation and sanitization
- Implement proper logging and monitoring
- Add security headers to API responses 