from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import Equipment, Gym, User
from app.schemas import EquipmentCreate, EquipmentUpdate, EquipmentResponse
from app.security import get_current_manager

router = APIRouter(prefix="/equipment", tags=["Equipment"])

@router.get("/gyms/{gym_id}/equipment", response_model=List[EquipmentResponse])
def get_gym_equipment(gym_id: int, db: Session = Depends(get_db)):
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")
    
    equipment = db.query(Equipment).filter(Equipment.gym_id == gym_id).all()
    return equipment

@router.post("/gyms/{gym_id}/equipment", response_model=EquipmentResponse, status_code=status.HTTP_201_CREATED)
def add_equipment(
    gym_id: int,
    equipment: EquipmentCreate,
    current_user: User = Depends(get_current_manager),
    db: Session = Depends(get_db)
):
    gym = db.query(Gym).filter(Gym.id == gym_id, Gym.manager_id == current_user.id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found or not authorized")
    
    db_equipment = Equipment(**equipment.dict(), gym_id=gym_id)
    db.add(db_equipment)
    db.commit()
    db.refresh(db_equipment)
    return db_equipment

@router.put("/{equipment_id}", response_model=EquipmentResponse)
def update_equipment(
    equipment_id: int,
    equipment_update: EquipmentUpdate,
    current_user: User = Depends(get_current_manager),
    db: Session = Depends(get_db)
):
    equipment = db.query(Equipment).join(Gym).filter(
        Equipment.id == equipment_id,
        Gym.manager_id == current_user.id
    ).first()
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found or not authorized")
    
    for key, value in equipment_update.dict(exclude_unset=True).items():
        setattr(equipment, key, value)
    
    db.commit()
    db.refresh(equipment)
    return equipment

@router.delete("/{equipment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_equipment(
    equipment_id: int,
    current_user: User = Depends(get_current_manager),
    db: Session = Depends(get_db)
):
    equipment = db.query(Equipment).join(Gym).filter(
        Equipment.id == equipment_id,
        Gym.manager_id == current_user.id
    ).first()
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found or not authorized")
    
    db.delete(equipment)
    db.commit()
    return None