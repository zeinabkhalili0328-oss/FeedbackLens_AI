# FeedbackLens AI
## Product Requirements Document (PRD)

### 1. Project Overview

FeedbackLens AI is an AI-powered customer feedback analysis platform designed to help businesses understand customer opinions, identify problems, and improve their products and services.

### 2. Target Audience

Business owners, managers, and customer experience teams.

### 3. Input Data

- Customer feedback text
- Feedback source
- Submission date
- Customer rating (optional)
- Product or service name (optional)
- Language (automatically detected)

### 4. Core Features

1. Feedback submission
2. CSV file upload
3. AI sentiment analysis
4. Topic extraction
5. Aspect-based sentiment analysis
6. Customer problem detection
7. Positive point detection
8. Feedback summarization
9. AI-powered business recommendations
10. Analytics dashboard
11. Feedback filtering and search
12. Report generation

### 5. AI Analysis

Supported sentiments:
- Positive
- Negative
- Neutral
- Mixed

The AI must support multiple languages and return structured JSON responses.

### 6. Dashboard

The dashboard must display:

- Total feedback count
- Positive, negative, neutral, and mixed feedback statistics
- Most frequent topics
- Main customer complaints
- Customer satisfaction insights
- AI-generated recommendations

### 7. Technology Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Python, FastAPI
- Database: SQLite
- Data Processing: Pandas
- Visualization: Chart.js
- AI Integration: LLM API
- Version Control: Git and GitHub

### 8. Project Architecture

The application consists of:

- Frontend
- Backend API
- AI Service
- Database
- Analytics Dashboard

### 9. Project Constraints

- Development duration: 20 days
- Daily development time: 4–5 hours
- Development method: AI-assisted development
- Application type: Web Application

### 10. Success Criteria

- Accept text and CSV feedback.
- Validate and store feedback.
- Perform real AI-powered analysis.
- Extract multiple topics from feedback.
- Generate actionable recommendations.
- Display analytical results in a responsive dashboard.
- Provide documentation and a working demonstration.