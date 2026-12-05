from sqlalchemy import (
    Boolean,
    Column,
    Integer,
    String,
    Text,
    Float,
    DateTime,
    ForeignKey,
    CheckConstraint,
    UniqueConstraint,
    func,
    Index
)

from app.database.connection import Base


class Business(Base):
    __tablename__ = "businesses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    industry = Column(String)
    description = Column(Text, nullable=True)
    email = Column(String, nullable=True)
    website = Column(String, nullable=True)
    created_at = Column(DateTime, server_default=func.now())


class FeedbackSource(Base):
    __tablename__ = "feedback_sources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, unique=True)
    description = Column(Text)
    is_active = Column(Boolean, default=True, nullable=False)


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(
        Integer,
        ForeignKey("businesses.id", ondelete="CASCADE"),
        nullable=False
    )
    source_id = Column(
        Integer,
        ForeignKey("feedback_sources.id"),
        nullable=False
    )
    content = Column(Text, nullable=False)
    rating = Column(Float)
    language = Column(String)
    product_name = Column(String)
    created_at = Column(DateTime, server_default=func.now())

    __table_args__ = (
        CheckConstraint("length(trim(content)) > 0"),
        CheckConstraint("rating IS NULL OR rating BETWEEN 0 AND 5"),
        Index("idx_feedback_business", "business_id"),
        Index("idx_feedback_created_at", "created_at"),
    )


class AnalysisRun(Base):
    __tablename__ = "analysis_runs"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(
        Integer,
        ForeignKey("businesses.id", ondelete="CASCADE"),
        nullable=False
    )
    status = Column(String, nullable=False, default="pending")
    total_feedback = Column(Integer, default=0, nullable=False)
    processed_feedback = Column(Integer, default=0, nullable=False)
    error_message = Column(Text)
    started_at = Column(DateTime)
    completed_at = Column(DateTime)
    created_at = Column(DateTime, server_default=func.now())

    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'processing', 'completed', 'failed')"
        ),
    )


class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(Integer, primary_key=True, index=True)
    feedback_id = Column(
        Integer,
        ForeignKey("feedback.id", ondelete="CASCADE"),
        nullable=False
    )
    run_id = Column(
        Integer,
        ForeignKey("analysis_runs.id", ondelete="CASCADE"),
        nullable=False
    )
    sentiment = Column(String, nullable=False)
    confidence = Column(Float)
    summary = Column(Text)
    detected_language = Column(String)
    created_at = Column(DateTime, server_default=func.now())

    __table_args__ = (
        CheckConstraint(
            "sentiment IN ('positive', 'negative', 'neutral', 'mixed')"
        ),
        CheckConstraint(
            "confidence IS NULL OR confidence BETWEEN 0 AND 1"
        ),
        UniqueConstraint("feedback_id", "run_id"),
        Index("idx_analysis_feedback", "feedback_id"),
        Index("idx_analysis_run", "run_id"),
    )


class ExtractedTopic(Base):
    __tablename__ = "extracted_topics"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(
        Integer,
        ForeignKey("analyses.id", ondelete="CASCADE"),
        nullable=False
    )
    topic_name = Column(String, nullable=False)
    sentiment = Column(String, nullable=False)
    relevance_score = Column(Float)

    __table_args__ = (
        CheckConstraint(
            "sentiment IN ('positive', 'negative', 'neutral', 'mixed')"
        ),
        CheckConstraint(
            "relevance_score IS NULL OR relevance_score BETWEEN 0 AND 1"
        ),
        Index("idx_topics_analysis", "analysis_id"),
    )


class Recommendation(Base):
    __tablename__ = "recommendations"
    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(
        Integer,
        ForeignKey("analysis_runs.id", ondelete="CASCADE"),
        nullable=False
    )
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    priority = Column(String, nullable=False)
    related_topic = Column(String)
    created_at = Column(DateTime, server_default=func.now())

    __table_args__ = (
        CheckConstraint("priority IN ('high', 'medium', 'low')"),
        Index("idx_recommendations_run", "run_id"),
    )