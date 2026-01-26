from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from typing import List, Optional
from math import radians, sin, cos, sqrt, atan2

from app.database import get_db
from app.models import Gym, Equipment, Services, Photo, Review, OpeningHours, ClassSchedule, Classe
from app.routers import reviews
from app.schemas import GymCreate, GymUpdate, GymResponse, GymDetailResponse
from app.security import get_current_manager, get_current_user
from app import models


router = APIRouter( tags=["Gyms"])


def calculate_distance(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate distance between two GPS coordinates using Haversine formula"""
    R = 6371.0  # Earth radius in km
    lat1, lng1, lat2, lng2 = map(radians, [lat1, lng1, lat2, lng2])
    dlat = lat2 - lat1
    dlng = lng2 - lng1
    
    a = sin(dlat / 2)**2 + cos(lat1) * cos(lat2) * sin(dlng / 2)**2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    
    distance = R * c
    return distance


@router.get("/search", response_model=List[GymResponse])
def search_gyms(
    lat: float,
    lng: float,
    radius: int = 15,
    skip: int = 0,
    limit: int = 20,
    service: Optional[str] = None,
    equipment: Optional[str] = None,
    women_only: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    """
    Search gyms by proximity and filters
    - lat, lng: User's location
    - radius: Search radius in km (default: 15)
    - Filters: service, equipment, women_only
    """
    # Start with all gyms
    query = db.query(Gym)
    
    # Apply women_only filter
    if women_only is not None:
        query = query.filter(Gym.women_only == women_only)
    
    # Apply service filter
    if service:
        query = query.join(Services).filter(Services.name.ilike(f"%{service}%"))
    
    # Apply equipment filter
    if equipment:
        query = query.join(Equipment).filter(Equipment.name.ilike(f"%{equipment}%"))
    
    # Get all matching gyms
    all_gyms = query.all()
    
    # Filter by distance and format response
    nearby_gyms = []
    for gym in all_gyms:
        distance = calculate_distance(lat, lng, gym.latitude, gym.longitude)
        if distance <= radius:
            # Get equipment as list of strings
            equipment_list = db.query(Equipment).filter(Equipment.gym_id == gym.id).all()
            equipment_names = [eq.name for eq in equipment_list]
            
            # Get services as list of strings
            services_list = db.query(Services).filter(Services.gym_id == gym.id).all()
            services_names = [svc.name for svc in services_list]
            
            # Get reviews count and rating
            reviews = db.query(Review).filter(Review.gym_id == gym.id).all()
            reviews_count = len(reviews)
            rating_value = (sum(r.rating for r in reviews) / len(reviews)) if reviews else 0
            
            # Get first photo
            photo = db.query(Photo).filter(Photo.gym_id == gym.id).first()
            image_url = photo.url if photo else None
            
            # Directly set in __dict__ to bypass SQLAlchemy's relationship descriptor
            gym.__dict__['equipment'] = equipment_names
            gym.__dict__['services'] = services_names
            gym.__dict__['reviews'] = reviews_count
            gym.__dict__['rating'] = rating_value
            gym.__dict__['image'] = image_url
            gym.__dict__['distance'] = distance
            
            nearby_gyms.append(gym)
    
    # Sort by distance
    nearby_gyms.sort(key=lambda g: getattr(g, 'distance', float('inf')))
    
    # Apply pagination
    return nearby_gyms[skip:skip + limit]




@router.put("/{gym_id}", response_model=GymDetailResponse)
def get_gym(gym_id: int, db: Session = Depends(get_db)):
    """Get detailed information about a specific gym"""
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gym not found"
        )
    
    #  Add equipment and services arrays
    equipment_list = db.query(Equipment).filter(Equipment.gym_id == gym_id).all()
    equipment_names = [eq.name for eq in equipment_list]
    
    services_list = db.query(Services).filter(Services.gym_id == gym_id).all()
    services_names = [svc.name for svc in services_list]
    
    # Add reviews count and rating
    reviews = db.query(Review).filter(Review.gym_id == gym_id).all()
    reviews_count = len(reviews)
    rating_value = (sum(r.rating for r in reviews) / len(reviews)) if reviews else 0
    
    # Directly set in __dict__ to bypass SQLAlchemy's relationship descriptor
    gym.__dict__['equipment'] = equipment_names
    gym.__dict__['services'] = services_names
    gym.__dict__['reviews'] = reviews_count
    gym.__dict__['rating'] = rating_value
    
    return gym

@router.get("/manager/my-gyms", response_model=List[GymResponse])
def get_my_gyms(
    current_user: models.User = Depends(get_current_manager),
    db: Session = Depends(get_db)
):
    """Get all gyms managed by the current manager"""
    gyms = db.query(Gym).filter(Gym.manager_id == current_user.id).all()
    
    #  Add equipment and services for each gym
    for gym in gyms:
        equipment_list = db.query(Equipment).filter(Equipment.gym_id == gym.id).all()
        equipment_names = [eq.name for eq in equipment_list]
        
        services_list = db.query(Services).filter(Services.gym_id == gym.id).all()
        services_names = [svc.name for svc in services_list]
        
        # Directly set in __dict__ to bypass SQLAlchemy's relationship descriptor
        gym.__dict__['equipment'] = equipment_names
        gym.__dict__['services'] = services_names
        gym.__dict__['reviews'] = len(gym.reviews)
    return gyms

@router.get("/", response_model=List[GymResponse])
def get_all_gyms(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get all gyms (for user dashboard)"""
    gyms = db.query(Gym).offset(skip).limit(limit).all()
    
    
    for gym in gyms:
        reviews = db.query(Review).filter(Review.gym_id == gym.id).all()
        reviews_count = len(reviews)
        rating_value = (sum(r.rating for r in reviews) / len(reviews)) if reviews else 0
        
        # Get first photo
        photo = db.query(Photo).filter(Photo.gym_id == gym.id).first()
        image_url = photo.url if photo else None
        
        # Get equipment as list of strings
        equipment_list = db.query(Equipment).filter(Equipment.gym_id == gym.id).all()
        equipment_names = [eq.name for eq in equipment_list]
        
        # Get services as list of strings
        services_list = db.query(Services).filter(Services.gym_id == gym.id).all()
        services_names = [svc.name for svc in services_list]
        
        # Directly set in __dict__ to bypass SQLAlchemy's relationship descriptor
        gym.__dict__['reviews'] = reviews_count
        gym.__dict__['rating'] = rating_value
        gym.__dict__['image'] = image_url
        gym.__dict__['equipment'] = equipment_names
        gym.__dict__['services'] = services_names
        gym.__dict__['distance'] = 0
    
    return gyms

@router.post("/", response_model=GymResponse, status_code=status.HTTP_201_CREATED)
def create_gym(
    gym_data: GymCreate,
    current_user: models.User = Depends(get_current_manager),
    db: Session = Depends(get_db)
):
    """Create a new gym (manager only)"""
    try:
        print(f"🔵 Received request from user: {current_user.id}")
        print(f"🔵 Gym data: {gym_data}")
        
        new_gym = Gym(
            name=gym_data.name,
            description=gym_data.description,
            address=gym_data.address,
            latitude=gym_data.latitude,
            longitude=gym_data.longitude,
            phone=gym_data.phone,
            women_only=gym_data.women_only,
            manager_id=current_user.id
        )
        
        db.add(new_gym)
        db.flush()
        
        print(f"🟢 Gym created with ID: {new_gym.id}")
        
        if gym_data.equipment:
            for eq_name in gym_data.equipment:
                equipment = Equipment(name=eq_name, gym_id=new_gym.id)
                db.add(equipment)
        
        if gym_data.services:
            for svc_name in gym_data.services:
                service = Services(
                    name=svc_name, 
                    gym_id=new_gym.id,
                    category="General",
                    description=None
                )
                db.add(service)
        
        db.commit()
        db.refresh(new_gym)
        
        # Format response to match GymResponse schema
        # Get equipment as list of strings
        equipment_list = db.query(Equipment).filter(Equipment.gym_id == new_gym.id).all()
        equipment_names = [eq.name for eq in equipment_list]
        
        # Get services as list of strings
        services_list = db.query(Services).filter(Services.gym_id == new_gym.id).all()
        services_names = [svc.name for svc in services_list]
        
        # Directly set in __dict__ to bypass SQLAlchemy's relationship descriptor
        # Set reviews count (new gym has no reviews yet)
        new_gym.__dict__['equipment'] = equipment_names
        new_gym.__dict__['services'] = services_names
        new_gym.__dict__['reviews'] = 0
        new_gym.__dict__['rating'] = 0.0
        new_gym.__dict__['image'] = None
        new_gym.__dict__['distance'] = None
        
        print(f"🟢 Gym fully created!")
        return new_gym
        
    except Exception as e:
        print(f"🔴 ERROR: {str(e)}")
        print(f"🔴 ERROR TYPE: {type(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{gym_id}/reviews")
def get_gym_reviews(gym_id: int, db: Session = Depends(get_db)):
    """Get all reviews for a gym (public)"""
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gym not found"
        )
    
    reviews = db.query(Review).filter(Review.gym_id == gym_id).all()
    return reviews


@router.get("/{gym_id}/equipment")
def get_gym_equipment(gym_id: int, db: Session = Depends(get_db)):
    """Get all equipment for a gym (public)"""
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gym not found"
        )
    
    equipment = db.query(Equipment).filter(Equipment.gym_id == gym_id).all()
    return equipment


@router.get("/{gym_id}/photos")
def get_gym_photos(gym_id: int, db: Session = Depends(get_db)):
    """Get all photos for a gym (public)"""
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gym not found"
        )
    
    photos = db.query(Photo).filter(Photo.gym_id == gym_id).all()
    return photos


@router.get("/{gym_id}/opening-hours")
def get_gym_opening_hours(gym_id: int, db: Session = Depends(get_db)):
    """Get opening hours for a gym (public)"""
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gym not found"
        )
    
    opening_hours = db.query(OpeningHours).filter(
        OpeningHours.gym_id == gym_id
    ).order_by(OpeningHours.day_of_week).all()
    
    return opening_hours


@router.get("/{gym_id}/classes")
def get_gym_classes(gym_id: int, db: Session = Depends(get_db)):
    """Get class schedule for a gym (public)"""
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gym not found"
        )
    
    class_schedules = db.query(ClassSchedule).filter(
        ClassSchedule.gym_id == gym_id
    ).all()
    
    # Include class details
    result = []
    for schedule in class_schedules:
        classe = db.query(Classe).filter(Classe.id == schedule.class_id).first()
        result.append({
            "schedule_id": schedule.id,
            "day_of_week": schedule.day_of_week,
            "start_time": schedule.start_time.isoformat(),
            "end_time": schedule.end_time.isoformat(),
            "instructor": schedule.instructor,
            "class": {
                "id": classe.id if classe else None,
                "name": classe.name if classe else "Unknown",
                "duration_minutes": classe.duration_minutes if classe else None,
                "description": classe.description if classe else None
            }
        })
    
    return result


@router.get("/{gym_id}/services")
def get_gym_services(gym_id: int, db: Session = Depends(get_db)):
    """Get all services for a gym (public)"""
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gym not found"
        )
    
    services = db.query(Services).filter(Services.gym_id == gym_id).all()
    return services
