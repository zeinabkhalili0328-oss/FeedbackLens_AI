import json
import re

from sqlalchemy.orm import Session

from app.models import models
from app.services.ai.openrouter_service import get_openrouter_client


def generate_recommendations(db: Session, run_id: int):

    run = db.query(models.AnalysisRun).filter(
        models.AnalysisRun.id == run_id
    ).first()

    if not run:
        raise ValueError("Analysis run not found")

    if run.status != "completed":
        raise ValueError("Analysis run is not completed")

    existing_recommendations = db.query(
        models.Recommendation
    ).filter(
        models.Recommendation.run_id == run_id
    ).order_by(
        models.Recommendation.id.asc()
    ).all()

    if existing_recommendations:
        return [
            {
                "id": item.id,
                "title": item.title,
                "description": item.description,
                "priority": item.priority,
                "related_topic": item.related_topic
            }
            for item in existing_recommendations
        ]

    analyses = db.query(models.Analysis).filter(
        models.Analysis.run_id == run_id
    ).all()

    if not analyses:
        raise ValueError("No analysis results found")

    analysis_ids = [item.id for item in analyses]

    topics = db.query(models.ExtractedTopic).filter(
        models.ExtractedTopic.analysis_id.in_(analysis_ids)
    ).all()

    analysis_data = []

    for analysis in analyses:
        analysis_data.append({
            "sentiment": analysis.sentiment,
            "summary": analysis.summary,
            "topics": [
                {
                    "name": topic.topic_name,
                    "sentiment": topic.sentiment
                }
                for topic in topics
                if topic.analysis_id == analysis.id
            ]
        })

    prompt = f"""
You are an expert business consultant.

Analyze the following customer feedback analysis results.

Generate practical and specific recommendations
that can help the business improve customer experience.

Return ONLY valid JSON using this structure:

{{
    "recommendations": [
        {{
            "title": "Short recommendation title",
            "description": "Detailed actionable recommendation",
            "priority": "high, medium, or low",
            "related_topic": "Related topic name"
        }}
    ]
}}

Rules:
- Focus especially on recurring negative topics.
- Consider positive topics as strengths worth maintaining.
- Recommendations must be practical and actionable.
- Do not invent problems that are not supported by the data.
- Avoid duplicate recommendations.
- Use high, medium, or low for priority.
- Return an empty list if no recommendation is justified.
- Return valid JSON only.
- Generate no more than 5 recommendations.
- Keep each description concise but actionable.

Analysis data:

{json.dumps(analysis_data, ensure_ascii=False)}
"""

    client = get_openrouter_client()

    response = client.chat.completions.create(
        model="openrouter/free",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.2,
        max_tokens=3000
    )

    result = response.choices[0].message.content

    if not result:
        raise RuntimeError("AI returned an empty response")

    result = result.strip()
    result = re.sub(r"^(?:json)?\s*", "", result)
    result = re.sub(r"\s*$", "", result)

    try:
        data = json.loads(result)
    except json.JSONDecodeError as error:
        raise ValueError(
            f"AI returned invalid JSON: {result}"
        ) from error

    if not isinstance(data.get("recommendations"), list):
        raise ValueError("Invalid recommendations format")

    allowed_priorities = {"high", "medium", "low"}
    saved_recommendations = []

    try:
        for item in data["recommendations"]:

            title = item.get("title")
            description = item.get("description")
            priority = item.get("priority")
            related_topic = item.get("related_topic")

            if not title or not description:
                raise ValueError("Recommendation title and description are required")

            if priority not in allowed_priorities:
                raise ValueError("Invalid recommendation priority")

            recommendation = models.Recommendation(
                run_id=run_id,
                title=title,
                description=description,
                priority=priority,
                related_topic=related_topic
            )

            db.add(recommendation)
            saved_recommendations.append(recommendation)

        db.commit()
        for recommendation in saved_recommendations:
            db.refresh(recommendation)

        return [
            {
                "id": item.id,
                "title": item.title,
                "description": item.description,
                "priority": item.priority,
                "related_topic": item.related_topic
            }
            for item in saved_recommendations
        ]

    except Exception:
        db.rollback()
        raise