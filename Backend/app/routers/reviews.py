from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.database import get_db
from app.models import Review, Gym, User
from app.schemas import ReviewCreate, ReviewUpdate, ReviewResponse
from app.security import get_current_user

router = APIRouter(prefix="/reviews", tags=["Reviews"])

@router.get("/gyms/{gym_id}/reviews", response_model=List[ReviewResponse])
def get_gym_reviews(gym_id: int, db: Session = Depends(get_db)):
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")
    
    reviews = db.query(Review).filter(Review.gym_id == gym_id).all()
    
    # Add user info to each review
    result = []
    for review in reviews:
        review_dict = {
            "id": review.id,
            "rating": review.rating,
            "comment": review.comment,
            "detailed_ratings": review.detailed_ratings,
            "gym_id": review.gym_id,
            "user_id": review.user_id,
            "created_at": review.created_at,
            "user": {
                "username": review.user.username if review.user else "Anonymous"
            }
        }
        result.append(review_dict)
    
    return result

@router.post("/gyms/{gym_id}/reviews", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
def create_review(
    gym_id: int,
    review: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")
    
    # Check if user already reviewed
    existing = db.query(Review).filter(
        Review.gym_id == gym_id,
        Review.user_id == current_user.id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You already reviewed this gym")
    
    # Create review with detailed ratings
    db_review = Review(
        rating=review.rating,
        comment=review.comment,
        detailed_ratings=review.detailed_ratings.dict() if review.detailed_ratings else None,
        gym_id=gym_id,
        user_id=current_user.id
    )
    
    db.add(db_review)
    db.commit()
    db.refresh(db_review)
    
    return {
        "id": db_review.id,
        "rating": db_review.rating,
        "comment": db_review.comment,
        "detailed_ratings": db_review.detailed_ratings,
        "gym_id": db_review.gym_id,
        "user_id": db_review.user_id,
        "created_at": db_review.created_at,
        "user": {"username": current_user.username}
    }

@router.put("/{review_id}", response_model=ReviewResponse)
def update_review(
    review_id: int,
    review_update: ReviewUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    review = db.query(Review).filter(
        Review.id == review_id,
        Review.user_id == current_user.id
    ).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found or not authorized")
    
    # Update fields
    if review_update.rating is not None:
        review.rating = review_update.rating
    if review_update.comment is not None:
        review.comment = review_update.comment
    if review_update.detailed_ratings is not None:
        review.detailed_ratings = review_update.detailed_ratings.dict()
    
    db.commit()
    db.refresh(review)
    return review

@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    review = db.query(Review).filter(
        Review.id == review_id,
        Review.user_id == current_user.id
    ).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found or not authorized")
    
    db.delete(review)
    db.commit()
    return None