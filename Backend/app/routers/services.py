from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..models import Gym, User , Services 
from ..database import get_db

from .. import schemas,database,models
from ..security import get_current_manager

router = APIRouter()

@router.get('/',response_model=list[schemas.ServiceResponse],status_code=status.HTTP_200_OK)
def show_services(db : Session = Depends(database.get_db),current_manager : models.User=Depends(get_current_manager)):
    gym = db.query(models.Gym).filter(models.Gym.manager_id==current_manager.id).first()
    services = db.query(models.Services).filter(models.Services.gym_id==gym.id).all()
    if not services : 
        raise HTTPException(
            status_code = status.HTTP_404_NOT_FOUND,
            detail = 'THIS GYM SALLE HAS NO SERVICES YET'
        )
    return services

@router.get('/{service_id}',response_model=schemas.ServiceResponse,status_code=status.HTTP_200_OK)
def show_service(service_id : int,db : Session = Depends(database.get_db),current_manager : models.User=Depends(get_current_manager)):
    gym = db.query(models.Gym).filter(models.Gym.manager_id==current_manager.id).first()
    service = db.query(models.Services).filter(models.Services.gym_id==gym.id, models.Services.id == service_id).first()
    if not service : 
        raise HTTPException(
            status_code = status.HTTP_404_NOT_FOUND,
            detail = f'THIS GYM SALLE HAS NO SERVICE WITH THIS ID : {service_id}'
        ) 
    return service

@router.post('/',response_model=schemas.ServiceResponse,status_code = status.HTTP_201_CREATED)
def add_service(request :schemas.Service,db : Session = Depends(database.get_db),current_manager : models.User = Depends(get_current_manager)):
    gym = db.query(models.Gym).filter(models.Gym.manager_id == current_manager.id).first()
    if not gym:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No gym found for this manager")
    
    existing = db.query(models.Services).filter(
        models.Services.gym_id == gym.id,
        models.Services.name == request.name
    ).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="A service with this name already exists")
    
    new_service = models.Services(
        name = request.name,
        category = request.category,
        description = request.description,
        gym_id = gym.id
    )
    db.add(new_service)
    db.commit()
    db.refresh(new_service)
    return new_service

@router.delete("/{service_id}",status_code=status.HTTP_204_NO_CONTENT)
def delete_service(service_id : int,db : Session = Depends(database.get_db),current_manager : models.User = Depends(get_current_manager)):
    gym = db.query(models.Gym).filter(models.Gym.manager_id == current_manager.id).first()
    if not gym:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No gym found for this manager")
    
    deleted_service = db.query(models.Services).filter(
        models.Services.gym_id == gym.id,
        models.Services.id == service_id
    ).first()
    if not deleted_service :
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service not found")
    db.delete(deleted_service)
    db.commit()
    return None
@router.delete("/delete-all/{gym_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_all_services(
    gym_id: int,
    current_user: User = Depends(get_current_manager),
    db: Session = Depends(get_db)
):
    """Delete all services for a gym"""
    gym = db.query(Gym).filter(Gym.id == gym_id, Gym.manager_id == current_user.id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found or not authorized")
    
    db.query(Services).filter(models.Services.gym_id == gym_id).delete()
    db.commit()
    return None