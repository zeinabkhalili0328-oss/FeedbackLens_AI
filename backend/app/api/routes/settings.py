from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database.dependencies import get_db
from app.models import models


router = APIRouter(
    prefix="/api/settings",
    tags=["Settings"]
)


# =========================================
# PYDANTIC SCHEMAS
# =========================================

class BusinessUpdate(BaseModel):
    name: str | None = None
    industry: str | None = None
    description: str | None = None
    email: str | None = None
    website: str | None = None


class FeedbackSourceCreate(BaseModel):
    name: str
    description: str | None = None


class FeedbackSourceUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    is_active: bool | None = None


# =========================================
# BUSINESS INFORMATION
# =========================================

@router.get("/business/{business_id}")
def get_business_settings(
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

    return {
        "id": business.id,
        "name": business.name,
        "industry": business.industry,
        "description": business.description,
        "email": business.email,
        "website": business.website,
        "created_at": business.created_at
    }


@router.patch("/business/{business_id}")
def update_business_settings(
    business_id: int,
    business_data: BusinessUpdate,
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

    update_data = business_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update"
        )

    if "name" in update_data:
        if update_data["name"] is None or not update_data["name"].strip():
            raise HTTPException(
                status_code=400,
                detail="Business name cannot be empty"
            )
        update_data["name"] = update_data["name"].strip()

    for field in ("industry", "description", "email", "website"):
        if field in update_data and update_data[field] is not None:
            update_data[field] = update_data[field].strip()

    for field, value in update_data.items():
        setattr(business, field, value)

    db.commit()
    db.refresh(business)

    return {
        "message": "Business information updated successfully",
        "business": {
            "id": business.id,
            "name": business.name,
            "industry": business.industry,
            "description": business.description,
            "email": business.email,
            "website": business.website
        }
    }


# =========================================
# FEEDBACK SOURCES
# =========================================

@router.get("/sources")
def get_feedback_sources(
    db: Session = Depends(get_db)
):
    sources = db.query(
        models.FeedbackSource
    ).order_by(
        models.FeedbackSource.id.asc()
    ).all()

    return {
        "total_sources": len(sources),
        "sources": [
            {
                "id": source.id,
                "name": source.name,
                "description": source.description,
                "is_active": source.is_active
            }
            for source in sources
        ]
    }


@router.post("/sources", status_code=201)
def create_feedback_source(
    source_data: FeedbackSourceCreate,
    db: Session = Depends(get_db)
):
    name = source_data.name.strip()
    if not name:
        raise HTTPException(
            status_code=400,
            detail="Source name cannot be empty"
        )

    existing_source = db.query(
        models.FeedbackSource
    ).filter(
        models.FeedbackSource.name == name
    ).first()

    if existing_source:
        raise HTTPException(
            status_code=409,
            detail="A feedback source with this name already exists"
        )

    new_source = models.FeedbackSource(
        name=name,
        description=(
            source_data.description.strip()
            if source_data.description
            else None
        ),
        is_active=True
    )

    db.add(new_source)

    try:
        db.commit()
        db.refresh(new_source)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A feedback source with this name already exists"
        )

    return {
        "message": "Feedback source created successfully",
        "source": {
            "id": new_source.id,
            "name": new_source.name,
            "description": new_source.description,
            "is_active": new_source.is_active
        }
    }


@router.patch("/sources/{source_id}")
def update_feedback_source(
    source_id: int,
    source_data: FeedbackSourceUpdate,
    db: Session = Depends(get_db)
):
    source = db.query(
        models.FeedbackSource
    ).filter(
        models.FeedbackSource.id == source_id
    ).first()

    if not source:
        raise HTTPException(
            status_code=404,
            detail="Feedback source not found"
        )

    update_data = source_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update"
        )

    if "name" in update_data:
        if update_data["name"] is None or not update_data["name"].strip():
            raise HTTPException(
                status_code=400,
                detail="Source name cannot be empty"
            )

        update_data["name"] = update_data["name"].strip()

        duplicate = db.query(
            models.FeedbackSource
        ).filter(
            models.FeedbackSource.name == update_data["name"],
            models.FeedbackSource.id != source_id
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="A feedback source with this name already exists"
            )

    if "description" in update_data:
        if update_data["description"] is not None:
            update_data["description"] = update_data["description"].strip()

    for field, value in update_data.items():
        setattr(source, field, value)

    try:
        db.commit()
        db.refresh(source)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not update feedback source"
        )

    return {
        "message": "Feedback source updated successfully",
        "source": {
            "id": source.id,
            "name": source.name,
            "description": source.description,
            "is_active": source.is_active
        }
    }


@router.delete("/sources/{source_id}")
def delete_feedback_source(
    source_id: int,
    db: Session = Depends(get_db)
):
    source = db.query(
        models.FeedbackSource
    ).filter(
        models.FeedbackSource.id == source_id
    ).first()

    if not source:
        raise HTTPException(
            status_code=404,
            detail="Feedback source not found"
        )

    feedback_count = db.query(
        models.Feedback
    ).filter(
        models.Feedback.source_id == source_id
    ).count()

    if feedback_count > 0:
        raise HTTPException(
            status_code=409,
            detail=(
                "This source is used by existing feedback. "
                "Deactivate it instead of deleting it."
            )
        )

    db.delete(source)
    db.commit()
    return {
        "message": "Feedback source deleted successfully",
        "source_id": source_id
    }