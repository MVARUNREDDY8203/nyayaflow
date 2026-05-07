from pydantic import BaseModel
from typing import List, Optional
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

# --- SQLite Setup ---
DATABASE_URL = "sqlite:///./nyayaflow.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# --- SQLAlchemy Model ---
class ActionRecord(Base):
    __tablename__ = "action_records"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    case_details = Column(Text, default="")
    executive_summary = Column(Text, default="{}")
    parties = Column(Text, default="")        # stored as JSON string
    date = Column(String, default="")
    directives = Column(Text, default="")     # stored as JSON string
    actions = Column(Text, default="")        # stored as JSON string
    appeal = Column(Text, default="")         # stored as JSON string
    status = Column(String, default="approved")
    created_at = Column(DateTime, default=datetime.utcnow)
    verified_by = Column(String, default="")
    verified_at = Column(DateTime, nullable=True)
    modified_by = Column(String, default="")
    modified_at = Column(DateTime, nullable=True)
    approval_notes = Column(Text, default="")
    logs = Column(Text, default="[]")  # JSON string of logs


# Create tables
Base.metadata.create_all(bind=engine)


import uuid
from pydantic import Field

# --- Pydantic Models ---
class ExecutiveSummary(BaseModel):
    case_summary: str = ""
    compliance_summary: str = ""
    operational_impact: str = ""

class ActionItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    action: str = ""
    department: str = ""
    authority: str = ""
    assigned_officer: str = ""
    deadline: str = ""
    deadline_type: str = ""
    days_remaining: int = 0
    overdue: bool = False
    priority: str = ""
    confidence: str = ""
    evidence: str = ""
    risk_level: str = ""
    risk_reason: str = ""
    status: str = "Pending Review"


class AppealInfo(BaseModel):
    possible: str = ""
    deadline: str = ""
    reason: str = ""


class ExtractedData(BaseModel):
    case_details: str = ""
    executive_summary: ExecutiveSummary = ExecutiveSummary()
    parties: List[str] = []
    date: str = ""
    directives: List[str] = []
    actions: List[ActionItem] = []
    appeal: AppealInfo = AppealInfo()


class VerifyRequest(BaseModel):
    data: ExtractedData
    status: str = "approved"  # "approved" or "rejected"
    verified_by: str = "Human Reviewer"
    approval_notes: str = ""
    is_edited: bool = False


# --- DB Dependency ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
