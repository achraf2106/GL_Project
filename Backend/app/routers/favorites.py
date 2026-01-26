from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import Gym, User
from app.schemas import GymResponse
from app.security import get_current_user

router = APIRouter(prefix="/favorites", tags=["Favorites"])

@router.get("/", response_model=List[GymResponse])
def get_favorites(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all favorite gyms for current user"""
    return current_user.favorites

@router.post("/{gym_id}", status_code=status.HTTP_201_CREATED)
def add_favorite(
    gym_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Add gym to favorites"""
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")
    
    if gym in current_user.favorites:
        raise HTTPException(status_code=400, detail="Already in favorites")
    
    current_user.favorites.append(gym)
    db.commit()
    return {"message": "Added to favorites"}

@router.delete("/{gym_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_favorite(
    gym_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Remove gym from favorites"""
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")
    
    if gym not in current_user.favorites:
        raise HTTPException(status_code=400, detail="Not in favorites")
    
    current_user.favorites.remove(gym)
    db.commit()
    return None