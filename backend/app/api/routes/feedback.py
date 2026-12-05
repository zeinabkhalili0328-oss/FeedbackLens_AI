from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    Form,
    Body
)

from sqlalchemy.orm import Session

from app.database.dependencies import get_db
from app.models import models

from app.schemas.feedback import (
    FeedbackCreate,
    FeedbackResponse,
    FeedbackUpdate
)

from app.services.csv_service import (
    process_csv,
    process_excel
)


MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

router = APIRouter(
    prefix="/api/feedback",
    tags=["Feedback"]
)


# =========================================
# CREATE FEEDBACK
# =========================================

@router.post("/", response_model=FeedbackResponse, status_code=201)
def create_feedback(
    feedback: FeedbackCreate,
    db: Session = Depends(get_db)
):
    business = db.query(models.Business).filter(
        models.Business.id == feedback.business_id
    ).first()

    if not business:
        raise HTTPException(
            status_code=404,
            detail="Business not found"
        )

    source = db.query(models.FeedbackSource).filter(
        models.FeedbackSource.id == feedback.source_id
    ).first()

    if not source:
        raise HTTPException(
            status_code=404,
            detail="Feedback source not found"
        )

    new_feedback = models.Feedback(**feedback.model_dump())

    db.add(new_feedback)
    db.commit()
    db.refresh(new_feedback)

    return new_feedback


# =========================================
# GET ALL FEEDBACK
# =========================================

@router.get("/", response_model=list[FeedbackResponse])
def get_feedback(
    skip: int = 0,
    limit: int = 100,
    business_id: int | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(models.Feedback)

    if business_id is not None:
        query = query.filter(
            models.Feedback.business_id == business_id
        )

    return query.order_by(
        models.Feedback.id.desc()
    ).offset(skip).limit(limit).all()


# =========================================
# GET FEEDBACK BY ID
# =========================================

@router.get("/{feedback_id}", response_model=FeedbackResponse)
def get_feedback_by_id(
    feedback_id: int,
    db: Session = Depends(get_db)
):
    feedback = db.query(models.Feedback).filter(
        models.Feedback.id == feedback_id
    ).first()

    if not feedback:
        raise HTTPException(
            status_code=404,
            detail="Feedback not found"
        )

    return feedback


# =========================================
# UPDATE FEEDBACK
# =========================================

@router.patch("/{feedback_id}", response_model=FeedbackResponse)
def update_feedback(
    feedback_id: int,
    feedback_data: FeedbackUpdate,
    db: Session = Depends(get_db)
):
    feedback = db.query(models.Feedback).filter(
        models.Feedback.id == feedback_id
    ).first()

    if not feedback:
        raise HTTPException(
            status_code=404,
            detail="Feedback not found"
        )

    update_data = feedback_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(feedback, field, value)

    db.commit()
    db.refresh(feedback)

    return feedback


# =========================================
# DELETE FEEDBACK
# =========================================

@router.delete("/{feedback_id}")
def delete_feedback(
    feedback_id: int,
    db: Session = Depends(get_db)
):
    feedback = db.query(models.Feedback).filter(
        models.Feedback.id == feedback_id
    ).first()

    if not feedback:
        raise HTTPException(
            status_code=404,
            detail="Feedback not found"
        )

    db.delete(feedback)
    db.commit()

    return {
        "message": "Feedback deleted successfully",
        "feedback_id": feedback_id
    }


# =========================================
# BULK FEEDBACK IMPORT (CSV + EXCEL)
# =========================================
@router.post("/upload-csv")
async def upload_feedback_file(
    file: UploadFile = File(...),
    business_id: int = Form(...),
    source_id: int = Form(...),
    db: Session = Depends(get_db)
):

    filename = (file.filename or "").lower()

    if filename.endswith(".csv"):
        file_type = "csv"

    elif filename.endswith(".xlsx"):
        file_type = "excel"

    else:
        raise HTTPException(
            status_code=400,
            detail="Only CSV and XLSX files are allowed"
        )

    # Check business
    business = db.query(models.Business).filter(
        models.Business.id == business_id
    ).first()

    if not business:
        raise HTTPException(
            status_code=404,
            detail="Business not found"
        )

    # Check feedback source
    source = db.query(models.FeedbackSource).filter(
        models.FeedbackSource.id == source_id
    ).first()

    if not source:
        raise HTTPException(
            status_code=404,
            detail="Feedback source not found"
        )

    # Read file
    file_content = await file.read(MAX_FILE_SIZE + 1)

    if not file_content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    if len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size exceeds the 5 MB limit"
        )

    # Process CSV or Excel
    try:
        if file_type == "csv":
            result = process_csv(file_content)
        else:
            result = process_excel(file_content)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    # Save valid feedback records
    new_feedbacks = []

    for item in result["valid_feedback"]:
        new_feedback = models.Feedback(
            business_id=business_id,
            source_id=source_id,
            content=item["content"],
            rating=item["rating"],
            language=item["language"],
            product_name=item["product_name"]
        )

        new_feedbacks.append(new_feedback)

    try:
        db.add_all(new_feedbacks)
        db.commit()

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Could not save feedback data"
        )

    return {
        "message": "Feedback file processed successfully",
        "filename": file.filename,
        "file_type": file_type,
        "total_rows": result["total_rows"],
        "valid_count": result["valid_count"],
        "invalid_count": result["invalid_count"],
        "saved_count": len(new_feedbacks),
        "invalid_feedback": result["invalid_feedback"]
    }