from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import cloudinary
import cloudinary.uploader
from app.database import get_db
from app.models import Photo, Gym, User
from app.schemas import PhotoResponse
from app.security import get_current_manager
from app import models

router = APIRouter(prefix="/photos", tags=["Photos"])

@router.get("/gyms/{gym_id}/photos", response_model=List[PhotoResponse])
def get_gym_photos(gym_id: int, db: Session = Depends(get_db)):
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")
    
    photos = db.query(Photo).filter(Photo.gym_id == gym_id).all()
    return photos

@router.post("/gyms/{gym_id}/photos", response_model=PhotoResponse, status_code=status.HTTP_201_CREATED)
async def add_photo(
    gym_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_manager),
    db: Session = Depends(get_db)
):
    """
    Upload photo to Cloudinary and save URL to database
    """
    gym = db.query(Gym).filter(Gym.id == gym_id, Gym.manager_id == current_user.id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found or not authorized")
    
    # Validate file type
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    try:
        # Upload to Cloudinary
        upload_result = cloudinary.uploader.upload(
            file.file,
            folder=f"gyms/{gym_id}",  
            resource_type="image"
        )
        
        # Get the secure URL
        photo_url = upload_result['secure_url']
        
        # Save to database
        db_photo = Photo(
            url=photo_url,
            gym_id=gym_id,
            public_id=upload_result['public_id']  
        )
        db.add(db_photo)
        db.commit()
        db.refresh(db_photo)
        
        return db_photo
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to upload photo: {str(e)}"
        )

@router.delete("/{photo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_photo(
    photo_id: int,
    current_user: User = Depends(get_current_manager),
    db: Session = Depends(get_db)
):
    """
    Delete photo from Cloudinary and database
    """
    photo = db.query(Photo).join(Gym).filter(
        Photo.id == photo_id,
        Gym.manager_id == current_user.id
    ).first()
    
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found or not authorized")
    
    try:
        
        if hasattr(photo, 'public_id') and photo.public_id:
            cloudinary.uploader.destroy(photo.public_id)
        
        # Delete from database
        db.delete(photo)
        db.commit()
        
        return None
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to delete photo: {str(e)}"
        )