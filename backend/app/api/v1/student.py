from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, HttpUrl
from typing import Optional, List, Dict
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.models.student_profile import StudentProfile
from app.models.resume import Resume

from app.services.career_planner import (
    get_target_skills_for_role,
    normalize_skills,
    generate_learning_roadmap,
)

router = APIRouter()


# -------------------------
# Student Profile Schemas
# -------------------------
class StudentProfileBase(BaseModel):
    branch: Optional[str] = None
    semester: Optional[str] = None
    college_name: Optional[str] = None
    passing_year: Optional[int] = None

    skills: Optional[str] = None
    github_url: Optional[HttpUrl] = None
    linkedin_url: Optional[HttpUrl] = None
    portfolio_url: Optional[HttpUrl] = None


class StudentProfileResponse(StudentProfileBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True  # Pydantic V2 fix


# -------------------------
# Roadmap Schemas
# -------------------------
class RoadmapRequest(BaseModel):
    target_role: str  # e.g., "full_stack_developer"


class RoadmapResponse(BaseModel):
    target_role: str
    current_skills: List[str]
    target_skills: List[str]
    missing_skills: List[str]
    roadmap: Dict[str, List[str]]

    class Config:
        from_attributes = True


# -------------------------
# Helper
# -------------------------
def _split_skills(skills_str: Optional[str]) -> List[str]:
    if not skills_str:
        return []
    return [s.strip() for s in skills_str.split(",") if s.strip()]


# -------------------------
# CREATE / UPDATE PROFILE
# -------------------------
@router.post("/profile/{user_id}", response_model=StudentProfileResponse)
def create_or_update_profile(
    user_id: int,
    profile_data: StudentProfileBase,
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.role != "student":
        raise HTTPException(status_code=400, detail="User is not a student")

    profile = (
        db.query(StudentProfile)
        .filter(StudentProfile.user_id == user_id)
        .first()
    )

    if profile:
        for field, value in profile_data.dict(exclude_unset=True).items():
            setattr(profile, field, value)
    else:
        profile = StudentProfile(
            user_id=user_id,
            **profile_data.dict(exclude_unset=True),
        )
        db.add(profile)

    db.commit()
    db.refresh(profile)
    return profile


# -------------------------
# GET PROFILE
# -------------------------
@router.get("/profile/{user_id}", response_model=StudentProfileResponse)
def get_profile(user_id: int, db: Session = Depends(get_db)):
    profile = (
        db.query(StudentProfile)
        .filter(StudentProfile.user_id == user_id)
        .first()
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile


# -------------------------
# GENERATE LEARNING ROADMAP
# -------------------------
@router.post("/roadmap/{user_id}", response_model=RoadmapResponse)
def generate_student_roadmap(
    user_id: int,
    body: RoadmapRequest,
    db: Session = Depends(get_db),
):
    # 1. Validate User
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role != "student":
        raise HTTPException(status_code=400, detail="User is not a student")

    # 2. Skills from Profile
    profile = (
        db.query(StudentProfile)
        .filter(StudentProfile.user_id == user_id)
        .first()
    )
    profile_skills = _split_skills(profile.skills) if profile else []

    # 3. Skills from Latest Resume
    latest_resume = (
        db.query(Resume)
        .filter(Resume.user_id == user_id)
        .order_by(Resume.uploaded_at.desc())
        .first()
    )
    resume_skills = _split_skills(latest_resume.skills) if latest_resume else []

    # 4. Combine + Normalize
    combined_skills = normalize_skills(profile_skills + resume_skills)

    # 5. Target role required skills
    target_skills = get_target_skills_for_role(body.target_role)
    if not target_skills:
        raise HTTPException(
            status_code=400,
            detail=(
                "Unknown target role. Valid options: "
                "full_stack_developer, backend_developer, "
                "frontend_developer, data_scientist, ml_engineer"
            ),
        )

    # 6. Generate Roadmap
    roadmap = generate_learning_roadmap(combined_skills, target_skills)

    # 7. Missing skills
    missing = [s for s in target_skills if s.lower() not in combined_skills]

    # 8. Return response
    return RoadmapResponse(
        target_role=body.target_role,
        current_skills=combined_skills,
        target_skills=target_skills,
        missing_skills=missing,
        roadmap=roadmap,
    )
