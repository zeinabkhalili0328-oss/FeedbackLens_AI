PRAGMA foreign_keys = ON;

CREATE TABLE businesses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    industry TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE feedback_sources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    source_id INTEGER NOT NULL,
    content TEXT NOT NULL CHECK (length(trim(content)) > 0),
    rating REAL CHECK (rating IS NULL OR rating BETWEEN 0 AND 5),
    language TEXT,
    product_name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (source_id) REFERENCES feedback_sources(id) ON DELETE RESTRICT
);

CREATE TABLE analysis_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    total_feedback INTEGER NOT NULL DEFAULT 0,
    processed_feedback INTEGER NOT NULL DEFAULT 0,
    error_message TEXT,
    started_at DATETIME,
    completed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

CREATE TABLE analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    feedback_id INTEGER NOT NULL,
    run_id INTEGER NOT NULL,
    sentiment TEXT NOT NULL
        CHECK (sentiment IN ('positive', 'negative', 'neutral', 'mixed')),
    confidence REAL CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
    summary TEXT,
    detected_language TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (feedback_id) REFERENCES feedback(id) ON DELETE CASCADE,
    FOREIGN KEY (run_id) REFERENCES analysis_runs(id) ON DELETE CASCADE,
    UNIQUE (feedback_id, run_id)
);

CREATE TABLE extracted_topics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    analysis_id INTEGER NOT NULL,
    topic_name TEXT NOT NULL,
    sentiment TEXT NOT NULL
        CHECK (sentiment IN ('positive', 'negative', 'neutral', 'mixed')),
    relevance_score REAL
        CHECK (relevance_score IS NULL OR relevance_score BETWEEN 0 AND 1),
    FOREIGN KEY (analysis_id) REFERENCES analyses(id) ON DELETE CASCADE
);

CREATE TABLE recommendations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    priority TEXT NOT NULL
        CHECK (priority IN ('high', 'medium', 'low')),
    related_topic TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (run_id) REFERENCES analysis_runs(id) ON DELETE CASCADE
);

CREATE INDEX idx_feedback_business ON feedback(business_id);
CREATE INDEX idx_feedback_created_at ON feedback(created_at);
CREATE INDEX idx_analysis_feedback ON analyses(feedback_id);
CREATE INDEX idx_analysis_run ON analyses(run_id);
CREATE INDEX idx_topics_analysis ON extracted_topics(analysis_id);
CREATE INDEX idx_recommendations_run ON recommendations(run_id);