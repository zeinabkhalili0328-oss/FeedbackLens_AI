import json
import re

from app.services.ai.openrouter_service import get_openrouter_client


def analyze_feedback(content: str):
    if not content or not content.strip():
        raise ValueError("Feedback content cannot be empty")

    client = get_openrouter_client()

    prompt = f"""
You are an expert customer feedback analyst.

Analyze the following customer feedback.
The feedback can be written in ANY language.

Return ONLY a valid JSON object with this exact structure:

{{
    "sentiment": "positive, negative, neutral, or mixed",
    "detected_language": "language name",
    "summary": "short summary in English",
    "confidence": 0.0,
    "topics": [
        {{
            "topic_name": "topic name",
            "sentiment": "positive, negative, neutral, or mixed",
            "relevance_score": 0.0
        }}
    ],
    "positive_aspects": ["positive aspect 1"],
    "negative_aspects": ["negative aspect 1"]
}}

Rules:
- Detect the actual language of the feedback.
- Do not translate the original feedback unnecessarily.
- Identify the main topics discussed.
- Use confidence and relevance_score between 0 and 1.
- Do not invent information that is not present.
- If there are no positive or negative aspects, return an empty list.
- Return valid JSON only.

Customer feedback:
{content}
"""

    response = client.chat.completions.create(
        model="openrouter/free",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.2,
        max_tokens=1200
    )

    result = response.choices[0].message.content

    if not result:
        raise RuntimeError("AI returned an empty response")

    result = result.strip()

    result = re.sub(r"^(?:json)?\s*", "", result)
    result = re.sub(r"\s*$", "", result)

    try:
        analysis = json.loads(result)
    except json.JSONDecodeError as error:
        raise ValueError(
            f"AI returned invalid JSON: {result}"
        ) from error

    required_fields = [
        "sentiment",
        "detected_language",
        "summary",
        "confidence",
        "topics",
        "positive_aspects",
        "negative_aspects"
    ]

    for field in required_fields:
        if field not in analysis:
            raise ValueError(f"Missing analysis field: {field}")

    allowed_sentiments = {
        "positive",
        "negative",
        "neutral",
        "mixed"
    }

    if analysis["sentiment"] not in allowed_sentiments:
        raise ValueError("Invalid sentiment value")

    return analysis