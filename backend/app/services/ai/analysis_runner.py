from datetime import datetime

from sqlalchemy.orm import Session

from app.models import models
from app.services.ai.analysis_storage import analyze_and_save_feedback


def analyze_business_feedback(db: Session, business_id: int):

    business = db.query(models.Business).filter(
        models.Business.id == business_id
    ).first()

    if not business:
        raise ValueError("Business not found")

    feedbacks = db.query(models.Feedback).filter(
        models.Feedback.business_id == business_id
    ).order_by(models.Feedback.id.asc()).all()

    run = models.AnalysisRun(
        business_id=business_id,
        status="pending",
        total_feedback=len(feedbacks),
        processed_feedback=0
    )

    db.add(run)
    db.commit()
    db.refresh(run)

    run_id = run.id

    try:
        run.status = "processing"
        run.started_at = datetime.utcnow()
        db.commit()

        results = []

        for feedback in feedbacks:

            result = analyze_and_save_feedback(
                db=db,
                feedback_id=feedback.id,
                run_id=run_id
            )

            results.append(result)

            run = db.query(models.AnalysisRun).filter(
                models.AnalysisRun.id == run_id
            ).first()

            run.processed_feedback += 1
            db.commit()

        run = db.query(models.AnalysisRun).filter(
            models.AnalysisRun.id == run_id
        ).first()

        run.status = "completed"
        run.completed_at = datetime.utcnow()
        db.commit()

        return {
            "message": "Analysis completed successfully",
            "run_id": run_id,
            "business_id": business_id,
            "total_feedback": len(feedbacks),
            "processed_feedback": len(results),
            "status": "completed",
            "results": results
        }

    except Exception as error:

        db.rollback()

        run = db.query(models.AnalysisRun).filter(
            models.AnalysisRun.id == run_id
        ).first()

        if run:
            run.status = "failed"
            run.error_message = str(error)
            run.completed_at = datetime.utcnow()
            db.commit()

        raise