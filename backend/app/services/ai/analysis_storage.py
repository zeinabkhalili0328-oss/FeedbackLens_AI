from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models import models
from app.services.ai.analysis_service import analyze_feedback


def analyze_and_save_feedback(
    db: Session,
    feedback_id: int,
    run_id: int
):
    feedback = db.query(models.Feedback).filter(
        models.Feedback.id == feedback_id
    ).first()

    if not feedback:
        raise ValueError("Feedback not found")

    run = db.query(models.AnalysisRun).filter(
        models.AnalysisRun.id == run_id
    ).first()

    if not run:
        raise ValueError("Analysis run not found")

    if run.business_id != feedback.business_id:
        raise ValueError("Feedback does not belong to this business")

    result = analyze_feedback(feedback.content)

    analysis = models.Analysis(
        feedback_id=feedback.id,
        run_id=run.id,
        sentiment=result["sentiment"],
        confidence=result["confidence"],
        summary=result["summary"],
        detected_language=result["detected_language"]
    )

    try:
        db.add(analysis)
        db.flush()

        for topic in result["topics"]:
            extracted_topic = models.ExtractedTopic(
                analysis_id=analysis.id,
                topic_name=topic["topic_name"],
                sentiment=topic["sentiment"],
                relevance_score=topic["relevance_score"]
            )

            db.add(extracted_topic)

        db.commit()
        db.refresh(analysis)

        return {
            "analysis_id": analysis.id,
            "feedback_id": feedback.id,
            "run_id": run.id,
            "sentiment": analysis.sentiment,
            "confidence": analysis.confidence,
            "summary": analysis.summary,
            "detected_language": analysis.detected_language,
            "topics": result["topics"],
            "positive_aspects": result["positive_aspects"],
            "negative_aspects": result["negative_aspects"]
        }

    except Exception:
        db.rollback()
        raise