from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.dependencies import get_db
from app.services.ai.analysis_runner import analyze_business_feedback
from app.models import models

router = APIRouter(
    prefix="/api/analysis",
    tags=["AI Analysis"]
)


@router.post("/business/{business_id}")
def run_business_analysis(
    business_id: int,
    db: Session = Depends(get_db)
):
    try:
        result = analyze_business_feedback(
            db=db,
            business_id=business_id
        )

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {str(error)}"
        )

from app.services.ai.recommendation_service import generate_recommendations


@router.post("/recommendations/{run_id}")
def create_recommendations(
    run_id: int,
    db: Session = Depends(get_db)
):
    try:
        recommendations = generate_recommendations(
            db=db,
            run_id=run_id
        )

        return {
            "message": "Recommendations generated successfully",
            "run_id": run_id,
            "total_recommendations": len(recommendations),
            "recommendations": recommendations
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Recommendation generation failed: {str(error)}"
        )

@router.get("/recommendations/{run_id}")
def get_recommendations(
    run_id: int,
    db: Session = Depends(get_db)
):
    run = db.query(models.AnalysisRun).filter(
        models.AnalysisRun.id == run_id
    ).first()

    if not run:
        raise HTTPException(
            status_code=404,
            detail="Analysis run not found"
        )

    recommendations = db.query(
        models.Recommendation
    ).filter(
        models.Recommendation.run_id == run_id
    ).order_by(
        models.Recommendation.id.asc()
    ).all()

    return {
        "run_id": run_id,
        "total_recommendations": len(recommendations),
        "recommendations": [
            {
                "id": item.id,
                "title": item.title,
                "description": item.description,
                "priority": item.priority,
                "related_topic": item.related_topic
            }
            for item in recommendations
        ]
    }
@router.get("/business/{business_id}/runs")
def get_business_analysis_runs(
    business_id: int,
    db: Session = Depends(get_db)
):
    business = db.query(models.Business).filter(
        models.Business.id == business_id
    ).first()

    if not business:
        raise HTTPException(
            status_code=404,
            detail="Business not found"
        )

    runs = db.query(models.AnalysisRun).filter(
        models.AnalysisRun.business_id == business_id
    ).order_by(
        models.AnalysisRun.id.desc()
    ).all()

    return {
        "business_id": business_id,
        "total_runs": len(runs),
        "runs": [
            {
                "id": run.id,
                "status": run.status,
                "total_feedback": run.total_feedback,
                "processed_feedback": run.processed_feedback,
                "error_message": run.error_message,
                "started_at": run.started_at,
                "completed_at": run.completed_at,
                "created_at": run.created_at
            }
            for run in runs
        ]
    }
@router.get("/runs/{run_id}/results")
def get_analysis_results(
    run_id: int,
    db: Session = Depends(get_db)
):
    run = db.query(models.AnalysisRun).filter(
        models.AnalysisRun.id == run_id
    ).first()

    if not run:
        raise HTTPException(
            status_code=404,
            detail="Analysis run not found"
        )

    analyses = db.query(models.Analysis).filter(
        models.Analysis.run_id == run_id
    ).order_by(
        models.Analysis.id.asc()
    ).all()

    results = []

    for analysis in analyses:
        feedback = db.query(models.Feedback).filter(
            models.Feedback.id == analysis.feedback_id
        ).first()

        topics = db.query(models.ExtractedTopic).filter(
            models.ExtractedTopic.analysis_id == analysis.id
        ).all()

        results.append({
            "analysis_id": analysis.id,
            "feedback_id": analysis.feedback_id,
            "feedback_content": feedback.content if feedback else None,
            "sentiment": analysis.sentiment,
            "confidence": analysis.confidence,
            "summary": analysis.summary,
            "detected_language": analysis.detected_language,
            "topics": [
                {
                    "topic_name": topic.topic_name,
                    "sentiment": topic.sentiment,
                    "relevance_score": topic.relevance_score
                }
                for topic in topics
            ]
        })

    return {
        "run_id": run_id,
        "business_id": run.business_id,
        "total_results": len(results),
        "results": results
    }
@router.get("/business/{business_id}/dashboard")
def get_business_dashboard(
    business_id: int,
    db: Session = Depends(get_db)
):
    business = db.query(models.Business).filter(
        models.Business.id == business_id
    ).first()

    if not business:
        raise HTTPException(
            status_code=404,
            detail="Business not found"
        )

    # Count ALL feedback records for this business
    total_feedback = db.query(
        models.Feedback
    ).filter(
        models.Feedback.business_id == business_id
    ).count()

    latest_run = db.query(models.AnalysisRun).filter(
        models.AnalysisRun.business_id == business_id,
        models.AnalysisRun.status == "completed"
    ).order_by(
        models.AnalysisRun.id.desc()
    ).first()

    # Default values when no completed analysis exists
    if not latest_run:
        return {
            "business_id": business_id,
            "business_name": business.name,
            "latest_run_id": None,
            "total_feedback": total_feedback,
            "processed_feedback": 0,
            "sentiment_distribution": {
                "positive": 0,
                "negative": 0,
                "neutral": 0,
                "mixed": 0
            },
            "total_topics": 0,
            "topics": [],
            "total_recommendations": 0,
            "recommendations": [],
            "message": "No completed analysis found"
        }

    # Get analyses from the latest completed run
    analyses = db.query(models.Analysis).filter(
        models.Analysis.run_id == latest_run.id
    ).all()

    sentiment_counts = {
        "positive": 0,
        "negative": 0,
        "neutral": 0,
        "mixed": 0
    }

    for analysis in analyses:
        if analysis.sentiment in sentiment_counts:
            sentiment_counts[analysis.sentiment] += 1

    analysis_ids = [item.id for item in analyses]

    topics = []

    if analysis_ids:
        topics = db.query(
            models.ExtractedTopic
        ).filter(
            models.ExtractedTopic.analysis_id.in_(analysis_ids)
        ).all()

    recommendations = db.query(
        models.Recommendation
    ).filter(
        models.Recommendation.run_id == latest_run.id
    ).all()

    return {
        "business_id": business_id,
        "business_name": business.name,
        "latest_run_id": latest_run.id,

        # Current total feedback count
        "total_feedback": total_feedback,

        # Processed count from the latest completed run
        "processed_feedback": latest_run.processed_feedback,

        "sentiment_distribution": sentiment_counts,

        "total_topics": len(topics),
        "topics": [
            {
                "topic_name": topic.topic_name,
                "sentiment": topic.sentiment,
                "relevance_score": topic.relevance_score
            }
            for topic in topics
        ],

        "total_recommendations": len(recommendations),
        "recommendations": [
            {
                "title": item.title,
                "priority": item.priority,
                "related_topic": item.related_topic
            }
            for item in recommendations
        ]
    }