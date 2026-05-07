from fastapi import FastAPI, UploadFile, File, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import json

from backend.models.schema import (
    ActionRecord, ExtractedData, VerifyRequest, get_db
)
from pydantic import BaseModel

class StatusUpdateRequest(BaseModel):
    status: str

from backend.services.action_generator import process_document

app = FastAPI(title="NyayaFlow", description="Court Judgment Action Plan Generator")

# CORS — allow React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"status": "ok", "message": "NyayaFlow API is running"}


@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    """
    Accept PDF, extract text, send to Gemini, return structured JSON.
    """
    # Validate file type
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    try:
        file_bytes = await file.read()

        if len(file_bytes) == 0:
            raise HTTPException(status_code=400, detail="Empty file uploaded")

        result = process_document(file_bytes)
        return {"success": True, "data": result}

    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")


@app.post("/verify")
def verify_record(request: VerifyRequest, db: Session = Depends(get_db)):
    """
    Accept edited data, store approved records in SQLite.
    Only 'approved' records are saved.
    """
    if request.status == "rejected":
        return {"success": True, "message": "Record rejected, not saved"}

    try:
        from datetime import datetime
        initial_log = [{
            "timestamp": datetime.utcnow().isoformat(),
            "action": "Approved initial extraction",
            "user": request.verified_by,
            "details": request.approval_notes or ("Human edited before approval" if request.is_edited else "Approved as is")
        }]

        record = ActionRecord(
            case_details=request.data.case_details,
            executive_summary=json.dumps(request.data.executive_summary.model_dump()),
            parties=json.dumps([p for p in request.data.parties]),
            date=request.data.date,
            directives=json.dumps([d for d in request.data.directives]),
            actions=json.dumps([a.model_dump() for a in request.data.actions]),
            appeal=json.dumps(request.data.appeal.model_dump()),
            status="approved",
            verified_by=request.verified_by,
            verified_at=datetime.utcnow(),
            modified_by=request.verified_by if request.is_edited else "",
            modified_at=datetime.utcnow() if request.is_edited else None,
            approval_notes=request.approval_notes,
            logs=json.dumps(initial_log)
        )
        db.add(record)
        db.commit()
        db.refresh(record)

        return {"success": True, "message": "Record approved and saved", "id": record.id}

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to save: {str(e)}")


@app.get("/dashboard")
def get_dashboard(db: Session = Depends(get_db)):
    """
    Return all approved records.
    """
    records = db.query(ActionRecord).filter(
        ActionRecord.status == "approved"
    ).order_by(ActionRecord.created_at.desc()).all()

    result = []
    for r in records:
        result.append({
            "id": r.id,
            "case_details": r.case_details,
            "executive_summary": json.loads(r.executive_summary) if r.executive_summary else {},
            "parties": json.loads(r.parties) if r.parties else [],
            "date": r.date,
            "directives": json.loads(r.directives) if r.directives else [],
            "actions": json.loads(r.actions) if r.actions else [],
            "appeal": json.loads(r.appeal) if r.appeal else {},
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "verified_by": r.verified_by,
            "verified_at": r.verified_at.isoformat() if r.verified_at else None,
            "modified_by": r.modified_by,
            "modified_at": r.modified_at.isoformat() if r.modified_at else None,
            "approval_notes": r.approval_notes,
            "logs": json.loads(r.logs) if r.logs else [],
        })

    return {"success": True, "records": result, "total": len(result)}


@app.patch("/action/{action_id}/status")
def update_action_status(action_id: str, request: StatusUpdateRequest, db: Session = Depends(get_db)):
    allowed_statuses = ["Pending Review", "Approved", "Assigned", "In Progress", "Completed", "Escalated", "Rejected"]
    if request.status not in allowed_statuses:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    records = db.query(ActionRecord).filter(ActionRecord.status == "approved").all()
    for record in records:
        if not record.actions:
            continue
        actions = json.loads(record.actions)
        found = False
        for a in actions:
            if a.get("id") == action_id:
                a["status"] = request.status
                found = True
                break
        if found:
            from datetime import datetime
            current_logs = json.loads(record.logs) if record.logs else []
            current_logs.append({
                "timestamp": datetime.utcnow().isoformat(),
                "action": f"Task status updated to {request.status}",
                "user": "System User",
                "details": f"Task: {next((a.get('action') for a in actions if a.get('id') == action_id), action_id)}"
            })
            record.logs = json.dumps(current_logs)
            record.actions = json.dumps(actions)
            db.commit()
            return {"success": True, "message": "Status updated"}
            
    raise HTTPException(status_code=404, detail="Action not found")
