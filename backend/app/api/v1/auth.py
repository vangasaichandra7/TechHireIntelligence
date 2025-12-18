from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Literal
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User

router = APIRouter()


class UserRegister(BaseModel):
    name: str
    email: str
    password: str
    role: Literal["student", "placement_cell", "recruiter"]


class UserLogin(BaseModel):
    email: str
    password: str


@router.post("/register")
def register_user(user: UserRegister, db: Session = Depends(get_db)):
    # check if user already exists
    existing = db.query(User).filter(User.email == user.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")

    new_user = User(
        name=user.name,
        email=user.email,
        password=user.password,  # TODO: hash later
        role=user.role,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "User registered successfully",
        "id": new_user.id,
        "email": new_user.email,
        "role": new_user.role,
    }


@router.post("/login")
def login_user(user: UserLogin, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user.email).first()

    if not existing or existing.password != user.password:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # TODO: replace with real JWT later
    fake_token = f"fake-jwt-for-{existing.email}"

    return {
        "access_token": fake_token,
        "token_type": "bearer",
        "role": existing.role,
        "user_id": existing.id,
    }
