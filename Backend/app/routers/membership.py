from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import Gym, User
from app.schemas import GymResponse
from app.security import get_current_user
from app import models

router = APIRouter(prefix="/memberships", tags=["Memberships"])

@router.post("/gyms/{gym_id}/join", status_code=status.HTTP_201_CREATED)
def join_gym(
    gym_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")
    
    if gym in current_user.memberships:
        raise HTTPException(status_code=400, detail="Already a member")
    
    current_user.memberships.append(gym)
    db.commit()
    return {"message": "Successfully joined gym"}

@router.delete("/gyms/{gym_id}/leave", status_code=status.HTTP_204_NO_CONTENT)
def leave_gym(
    gym_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")
    
    if gym not in current_user.memberships:
        raise HTTPException(status_code=400, detail="Not a member")
    
    current_user.memberships.remove(gym)
    db.commit()
    return None

@router.get("/my-memberships", response_model=List[GymResponse])
def get_my_memberships(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return current_user.memberships