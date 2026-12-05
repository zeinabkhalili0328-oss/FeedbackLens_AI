# FeedbackLens AI — Database Design

## Database
SQLite

## Tables

### 1. businesses
Stores business information.

- id: INTEGER, Primary Key
- name: TEXT, NOT NULL
- industry: TEXT
- created_at: DATETIME

### 2. feedback_sources
Stores feedback sources.

- id: INTEGER, Primary Key
- name: TEXT, UNIQUE
- description: TEXT

### 3. feedback
Stores customer feedback.

- id: INTEGER, Primary Key
- business_id: INTEGER, Foreign Key
- source_id: INTEGER, Foreign Key
- content: TEXT, NOT NULL
- rating: REAL, 0 to 5
- language: TEXT
- product_name: TEXT
- created_at: DATETIME

### 4. analysis_runs
Stores each AI analysis execution.

- id: INTEGER, Primary Key
- business_id: INTEGER, Foreign Key
- status: TEXT
- total_feedback: INTEGER
- processed_feedback: INTEGER
- error_message: TEXT
- started_at: DATETIME
- completed_at: DATETIME
- created_at: DATETIME

### 5. analyses
Stores AI analysis results.

- id: INTEGER, Primary Key
- feedback_id: INTEGER, Foreign Key
- run_id: INTEGER, Foreign Key
- sentiment: TEXT
- confidence: REAL
- summary: TEXT
- detected_language: TEXT
- created_at: DATETIME

### 6. extracted_topics
Stores topics extracted by AI.

- id: INTEGER, Primary Key
- analysis_id: INTEGER, Foreign Key
- topic_name: TEXT
- sentiment: TEXT
- relevance_score: REAL

### 7. recommendations
Stores AI-generated business recommendations.

- id: INTEGER, Primary Key
- run_id: INTEGER, Foreign Key
- title: TEXT
- description: TEXT
- priority: TEXT
- related_topic: TEXT
- created_at: DATETIME

## Relationships

- One business has many feedback records.
- One business has many analysis runs.
- One feedback source has many feedback records.
- One feedback can have multiple analyses.
- One analysis run contains multiple analyses.
- One analysis can have multiple extracted topics.
- One analysis run can generate multiple recommendations.

## Validation Rules

- Feedback content cannot be empty.
- Rating must be between 0 and 5.
- Sentiment must be positive, negative, neutral, or mixed.
- Confidence must be between 0 and 1.
- Relevance score must be between 0 and 1.
- Analysis status must be pending, processing, completed, or failed.
- Recommendation priority must be high, medium, or low.