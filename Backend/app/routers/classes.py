from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import time

from .. import schemas, database, models
from ..security import get_current_manager

router = APIRouter()


@router.get('/', response_model=List[schemas.ClassWithSchedulesResponse], status_code=status.HTTP_200_OK)
def show_classes(
    db: Session = Depends(database.get_db),
    current_manager: models.User = Depends(get_current_manager)
):
    """Get all classes for the manager's gym"""
    gym = db.query(models.Gym).filter(models.Gym.manager_id == current_manager.id).first()
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='No gym found for this manager'
        )
    
    # Get all class schedules for this gym
    class_schedules = db.query(models.ClassSchedule).filter(
        models.ClassSchedule.gym_id == gym.id
    ).all()
    
    if not class_schedules:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='This gym has no classes yet'
        )
    
    # Group by class and include schedules
    result = []
    processed_classes = set()
    
    for schedule in class_schedules:
        if schedule.class_id not in processed_classes:
            classe = db.query(models.Classe).filter(models.Classe.id == schedule.class_id).first()
            if classe:
                # Get all schedules for this class
                class_schedules_list = db.query(models.ClassSchedule).filter(
                    models.ClassSchedule.class_id == classe.id,
                    models.ClassSchedule.gym_id == gym.id
                ).all()
                
                result.append({
                    "name": classe.name,
                    "duration_minutes": classe.duration_minutes,
                    "description": classe.description,
                    "schedules": [{
                        "week_days": [s.day_of_week],
                        "start_time": s.start_time.isoformat(),
                        "end_time": s.end_time.isoformat()
                    } for s in class_schedules_list]
                })
                processed_classes.add(schedule.class_id)
    
    return result


@router.get('/{class_id}', response_model=schemas.ClassWithSchedulesResponse, status_code=status.HTTP_200_OK)
def show_classe(
    class_id: int,
    db: Session = Depends(database.get_db),
    current_manager: models.User = Depends(get_current_manager)
):
    """Get a specific class by ID"""
    gym = db.query(models.Gym).filter(models.Gym.manager_id == current_manager.id).first()
    if not gym:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No gym found")
    
    classe = db.query(models.Classe).filter(models.Classe.id == class_id).first()
    if not classe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f'Class with ID {class_id} not found'
        )
    
    # Get schedules for this class in this gym
    class_schedules = db.query(models.ClassSchedule).filter(
        models.ClassSchedule.gym_id == gym.id,
        models.ClassSchedule.class_id == class_id
    ).all()
    
    return {
        "name": classe.name,
        "duration_minutes": classe.duration_minutes,
        "description": classe.description,
        "schedules": [{
            "week_days": [s.day_of_week],
            "start_time": s.start_time.isoformat(),
            "end_time": s.end_time.isoformat()
        } for s in class_schedules]
    }


@router.post('/', response_model=schemas.ClassWithSchedulesResponse, status_code=status.HTTP_201_CREATED)
def create_class(
    request: schemas.ClassSchedule,  # This should include class info and schedule
    db: Session = Depends(database.get_db),
    current_manager: models.User = Depends(get_current_manager)
):
    """Create a new class with schedule"""
    gym = db.query(models.Gym).filter(models.Gym.manager_id == current_manager.id).first()
    if not gym:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No gym found for this manager")
    
    # Check if class with same name already exists
    existing_class = db.query(models.Classe).filter(models.Classe.name == request.name).first()
    if existing_class:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='A class with this name already exists'
        )
    
    # Create the class
    new_class = models.Classe(
        name=request.name,
        duration_minutes=request.duration_minutes or 60,  # Default 60 minutes
        description=None  # ClassSchedule schema doesn't have description
    )
    db.add(new_class)
    db.flush()  # Get the ID without committing
    
    # Create schedules for each day
    for day in request.week_days:
        class_schedule = models.ClassSchedule(
            day_of_week=day,
            start_time=request.start_time,
            end_time=request.end_time,
            instructor=None,  # Can be added later
            gym_id=gym.id,
            class_id=new_class.id
        )
        db.add(class_schedule)
    
    db.commit()
    db.refresh(new_class)
    
    # Return the created class with schedules
    schedules = db.query(models.ClassSchedule).filter(
        models.ClassSchedule.class_id == new_class.id
    ).all()
    
    return {
        "name": new_class.name,
        "duration_minutes": new_class.duration_minutes,
        "description": new_class.description,
        "schedules": [{
            "week_days": [s.day_of_week],
            "start_time": s.start_time.isoformat(),
            "end_time": s.end_time.isoformat()
        } for s in schedules]
    }


@router.put('/{class_id}', response_model=schemas.ClassWithSchedulesResponse, status_code=status.HTTP_200_OK)
def edit_class_schedule(
    class_id: int,
    request: schemas.ClassSchedule,
    db: Session = Depends(database.get_db),
    current_manager: models.User = Depends(get_current_manager)
):
    """Update class schedule"""
    gym = db.query(models.Gym).filter(models.Gym.manager_id == current_manager.id).first()
    if not gym:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No gym found")
    
    classe = db.query(models.Classe).filter(models.Classe.id == class_id).first()
    if not classe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    # Delete existing schedules for this class
    db.query(models.ClassSchedule).filter(
        models.ClassSchedule.gym_id == gym.id,
        models.ClassSchedule.class_id == class_id
    ).delete()
    
    # Update class name if provided
    if request.name:
        classe.name = request.name
    
    # Create new schedules
    for day in request.week_days:
        class_schedule = models.ClassSchedule(
            day_of_week=day,
            start_time=request.start_time,
            end_time=request.end_time,
            instructor=None,
            gym_id=gym.id,
            class_id=class_id
        )
        db.add(class_schedule)
    
    db.commit()
    db.refresh(classe)
    
    # Return updated class
    schedules = db.query(models.ClassSchedule).filter(
        models.ClassSchedule.class_id == class_id
    ).all()
    
    return {
        "name": classe.name,
        "duration_minutes": classe.duration_minutes,
        "description": classe.description,
        "schedules": [{
            "week_days": [s.day_of_week],
            "start_time": s.start_time.isoformat(),
            "end_time": s.end_time.isoformat()
        } for s in schedules]
    }


@router.delete('/{class_id}', status_code=status.HTTP_204_NO_CONTENT)
def delete_class(
    class_id: int,
    db: Session = Depends(database.get_db),
    current_manager: models.User = Depends(get_current_manager)
):
    """Delete a class and its schedules"""
    gym = db.query(models.Gym).filter(models.Gym.manager_id == current_manager.id).first()
    if not gym:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No gym found")
    
    classe = db.query(models.Classe).filter(models.Classe.id == class_id).first()
    if not classe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    # Delete schedules (cascade should handle this, but being explicit)
    db.query(models.ClassSchedule).filter(
        models.ClassSchedule.gym_id == gym.id,
        models.ClassSchedule.class_id == class_id
    ).delete()
    
    # Delete the class
    db.delete(classe)
    db.commit()
    
    return None
