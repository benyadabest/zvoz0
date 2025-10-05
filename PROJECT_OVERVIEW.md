# Zvoz Health - Smart Protocol Wallet

## Project Overview

A comprehensive treatment protocol management system for cancer patients, featuring AI-powered research, conflict detection, and intelligent protocol building. The system allows patients to manage their treatment protocols with AI assistance, upload existing protocols, and track progress through KPIs.

## Architecture

### Backend (Flask + Supabase)
- **Framework**: Flask with CORS support
- **Database**: PostgreSQL via Supabase
- **Authentication**: Supabase Auth with JWT tokens
- **AI Integration**: Anthropic Claude + Perplexity API
- **File Processing**: Excel, CSV, PDF, Word document parsing
- **Concurrent Processing**: ThreadPoolExecutor for parallel AI research

### Frontend (React + Vite)
- **Framework**: React 18 with Vite
- **Styling**: Tailwind CSS + DaisyUI
- **Theme**: Custom "zvozPurple" theme
- **State Management**: React hooks + Supabase client
- **File Upload**: Drag-and-drop with progress tracking

## Key Features Implemented

### 1. User Authentication & Profile Management
- **Supabase Auth**: Email/password authentication
- **Profile Setup**: Comprehensive patient context collection
- **Data Fields**:
  - Basic info: `first_name`, `age`, `weight_lbs`
  - Medical: `primary_condition`, `diagnosis`, `condition_stage`, `diagnosis_date`
  - Health: `allergies`, `comorbidities`, `primary_goals`

### 2. AI-Powered Treatment Research
- **Dual AI Integration**: Perplexity (primary) + Claude (fallback)
- **Research Service**: Comprehensive treatment analysis
- **Data Extraction**:
  - Generic names, RxNorm codes
  - Dosage recommendations
  - Risk/benefit scoring (1-100 scale)
  - Treatment categorization
  - Optimal scheduling
  - Food interaction warnings

### 3. Treatment Management System
- **CRUD Operations**: Create, read, update, delete treatments
- **Auto-save**: Real-time protocol updates (no explicit versioning)
- **Enhanced Treatment Fields**:
  - Basic: `name`, `category`, `description`
  - Medical: `dosage`, `frequency`, `route`, `with_food`
  - AI Data: `ai_risk_score`, `ai_benefit_score`, `goals`
  - Scheduling: `schedule` (times, days)
  - Patient: `patient_notes`

### 4. File Upload & AI Enrichment
- **Supported Formats**: Excel, CSV, PDF, Word, TXT
- **Concurrent Processing**: 5 parallel AI research calls
- **Conflict Detection**: Compares user data vs AI recommendations
- **Smart Merging**: User data takes precedence, AI fills gaps
- **Review Process**: Two-step upload (research → review → confirm)

### 5. Treatment Categories & Goals
- **Categories**: Standard of Care, Lifestyle, Off-Label Drugs, Supplements, Clinical Trial
- **Goal Hierarchy**: 
  - Disease Control (shrink tumor, prevent recurrence)
  - Symptom Management (pain, nausea, fatigue)
  - Quality of Life (energy, mood, sleep)
  - Preventive (cancer risk, complications)

### 6. User Interface
- **Responsive Design**: Mobile-first approach
- **Visual Treatment Display**: Pill-based treatment cards
- **Table View**: Detailed treatment information
- **Modal Forms**: Step-by-step treatment creation
- **Search Interface**: Treatment discovery and addition

## Key Architectural Decisions & Pivots

### 1. User Model Evolution
**Initial**: Multiple protocols per user
**Pivot 1**: One protocol per user with versioning
**Final**: One protocol per user with auto-save (no explicit versions)

**Rationale**: Simplified user experience while maintaining data integrity through auto-save functionality.

### 2. Treatment Data Structure
**Enhancement**: Expanded from basic treatment info to comprehensive medical data
- Added AI risk/benefit scoring
- Implemented hierarchical goal system
- Added scheduling and dosage management
- Integrated patient context for personalized recommendations

### 3. AI Integration Strategy
**Approach**: Dual AI system with conflict detection
- **Primary**: Perplexity API for research with citations
- **Fallback**: Claude API for reliability
- **Concurrent Processing**: ThreadPoolExecutor for performance
- **Conflict Resolution**: User data precedence with AI gap-filling

### 4. File Upload Architecture
**Implementation**: Two-step process with AI enrichment
1. **Upload & Research**: Concurrent AI analysis of all treatments
2. **Review & Confirm**: User review of enriched data with conflict highlighting

### 5. Database Schema Evolution
**Final Schema**:
- `user_profiles`: Patient context and medical history
- `treatments`: Enhanced treatment data with AI enrichment
- `kpi_trackers`: Progress tracking (pending implementation)

## Technical Implementation Details

### Backend Services
- **AI Service**: Anthropic Claude integration with error handling
- **Research Service**: Perplexity API with fallback to Claude
- **Document Parser**: Multi-format file processing
- **Upload Service**: Concurrent AI enrichment with conflict detection

### Frontend Components
- **App.jsx**: Authentication and routing logic
- **ProfileSetup.jsx**: Patient context collection
- **ProtocolBuilder.jsx**: Main application interface
- **TreatmentModal.jsx**: AI-powered treatment creation
- **FileUpload.jsx**: Drag-and-drop file processing
- **TreatmentTable.jsx**: Tabular treatment display

### API Endpoints
- **Authentication**: `/api/profile` (GET, POST, PUT)
- **Treatments**: `/api/treatments` (GET, POST, PUT, DELETE)
- **AI Research**: `/api/ai/research` (POST)
- **File Upload**: `/api/upload` (POST)

## Current Status

### ✅ Completed Features
1. User authentication and profile management
2. AI-powered treatment research and enrichment
3. Treatment CRUD operations with auto-save
4. File upload with concurrent AI processing
5. Conflict detection and resolution
6. Enhanced treatment data structure
7. Responsive UI with custom theming
8. Treatment categorization and goal hierarchy

### 🚧 Pending Implementation
1. **KPI Tracking**: Progress visualization and goal tracking
2. **Data Visualization**: Charts and analytics for treatment outcomes
3. **Advanced Scheduling**: Complex treatment timing management
4. **Export Functionality**: Protocol export in various formats

## Development Environment

### Backend Dependencies
```
Flask==3.0.0
Flask-CORS==4.0.0
supabase==2.9.0
anthropic==0.7.8
requests==2.31.0
openpyxl==3.1.2
pandas==2.1.4
python-docx==1.1.0
```

### Frontend Dependencies
```
React 18
Vite
Tailwind CSS
DaisyUI
Axios
Supabase JS Client
```

### Environment Variables
```
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SERVICE_KEY
CLAUDE_API_KEY
PERPLEXITY_API_KEY
```

## Key Challenges Resolved

### 1. Dependency Compatibility
- **Issue**: Supabase version conflicts with realtime/websockets
- **Solution**: Downgraded to compatible versions and updated requirements

### 2. AI API Integration
- **Issue**: Perplexity API payload structure
- **Solution**: Implemented correct model and payload format
- **Issue**: Claude API client initialization
- **Solution**: Fixed client instantiation and message creation

### 3. Frontend State Management
- **Issue**: Loading state management during authentication
- **Solution**: Implemented proper state tracking for profile checking

### 4. Concurrent Processing
- **Challenge**: Rate limiting and API reliability
- **Solution**: ThreadPoolExecutor with max 5 workers and timeout handling

## Performance Optimizations

### Backend
- **Concurrent AI Research**: 5x faster than sequential processing
- **Rate Limiting**: Max 5 concurrent API calls
- **Timeout Handling**: 30-second timeouts for API calls
- **Error Recovery**: Graceful degradation on AI failures

### Frontend
- **Lazy Loading**: Component-based architecture
- **State Optimization**: Minimal re-renders
- **File Processing**: Stream-based upload handling

## Security Considerations

### Authentication
- **JWT Tokens**: Supabase-managed authentication
- **Row Level Security**: Database-level access control
- **Service Key**: Backend operations with elevated permissions

### Data Privacy
- **Patient Data**: Encrypted storage via Supabase
- **API Keys**: Environment variable management
- **File Upload**: Secure file processing and cleanup

## Future Enhancements

### Short Term
1. **KPI Visualization**: Implement progress tracking charts
2. **Advanced Scheduling**: Complex treatment timing
3. **Export Features**: Protocol export in multiple formats

### Long Term
1. **Machine Learning**: Treatment outcome prediction
2. **Integration**: EHR system connectivity
3. **Analytics**: Population-level treatment insights
4. **Mobile App**: Native mobile application

## Development Notes

### Code Organization
- **Backend**: Modular route structure with service separation
- **Frontend**: Component-based architecture with clear separation of concerns
- **Database**: Normalized schema with JSONB for flexible data storage

### Testing Strategy
- **Manual Testing**: Comprehensive user flow testing
- **Error Handling**: Graceful degradation and user feedback
- **Performance**: Concurrent processing optimization

### Deployment Considerations
- **Backend**: Flask with environment variable configuration
- **Frontend**: Vite build with static hosting
- **Database**: Supabase cloud hosting with RLS
- **AI APIs**: Rate limiting and fallback strategies

## Conclusion

The Zvoz Health Smart Protocol Wallet represents a comprehensive solution for cancer treatment management, combining AI-powered research with intuitive user experience. The system successfully balances automation with user control, providing intelligent treatment recommendations while maintaining patient agency over their healthcare decisions.

The architecture supports scalability and future enhancements, with a solid foundation for advanced features like KPI tracking, data visualization, and predictive analytics. The concurrent AI processing and conflict detection systems ensure both performance and accuracy in treatment recommendations.
