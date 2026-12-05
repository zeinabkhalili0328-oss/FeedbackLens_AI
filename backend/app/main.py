from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database.connection import engine, Base
from app.models import models
from app.api.routes.feedback import router as feedback_router
from app.api.routes.analysis import router as analysis_router
from app.api.routes.settings import router as settings_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="FeedbackLens AI",
    description="AI-Powered Customer Feedback Analysis Platform",
    version="1.0.0"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(feedback_router)
app.include_router(analysis_router)
app.include_router(settings_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to FeedbackLens AI",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.get("/health/database")
def database_health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "database": "connected",
            "status": "healthy"
        }

    except Exception as error:
        return {
            "database": "disconnected",
            "error": str(error)
        }