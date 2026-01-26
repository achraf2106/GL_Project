from fastapi import APIRouter, Depends, HTTPException, status
from typing import List  
from sqlalchemy.orm import Session
from .. import schemas,database,models
from ..security import get_current_manager

router = APIRouter()

@router.get('/', response_model=List[schemas.SubscriptionPlanResponse], status_code=status.HTTP_200_OK)
# Add List import at top: from typing import List
def show_plans(db : Session = Depends(database.get_db),gym_manager : models.User=Depends(get_current_manager)):
    gym = db.query(models.Gym).filter(models.Gym.manager_id==gym_manager.id).first()
    plans = db.query(models.SubscriptionPlans).filter(models.SubscriptionPlans.gym_id==gym.id).all()
    if not plans : 
        raise HTTPException(
            status_code = status.HTTP_404_NOT_FOUND,
            detail = 'THIS GYM SALLE HAS NO PLANS YET'
        )
    return plans

@router.get('/{plan_id}',response_model=schemas.SubscriptionPlanResponse,status_code=status.HTTP_302_FOUND)
def show_plan(plan_id : int,db : Session = Depends(database.get_db),gym_manager : models.User=Depends(get_current_manager)):
    gym = db.query(models.Gym).filter(models.Gym.manager_id==gym_manager.id).first()
    plan = db.query(models.SubscriptionPlans).filter(models.SubscriptionPlans.gym_id==gym.id , models.SubscriptionPlans.id == plan_id).first()
    if not plan : 
        raise HTTPException(
            status_code = status.HTTP_404_NOT_FOUND,
            detail = f'THIS GYM SALLE HAS NO PLAN WITH THIS ID : {plan_id}'
        )    
    return plan

@router.post('/',response_model=schemas.SubscriptionPlanResponse,status_code=status.HTTP_201_CREATED)
def create_plan(request : schemas.SubscriptionPlan,db : Session = Depends(database.get_db),
                gym_manager : models.User=Depends(get_current_manager)):
    gym = db.query(models.Gym).filter(models.Gym.manager_id==gym_manager.id).first()
    existing = db.query(models.SubscriptionPlans).filter(
        models.SubscriptionPlans.gym_id == gym.id,
        models.SubscriptionPlans.name == request.name
    ).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="A plan with this name already exists")
    new_plan = models.SubscriptionPlans(
        name = request.name,
        price = request.price,
        duration_day = request.duration_days,
        description = request.description,
        gym_id= gym.id)
    db.add(new_plan)
    db.commit()
    db.refresh(new_plan)
    return new_plan


@router.put('/{plan_id}',response_model=schemas.SubscriptionPlanResponse,status_code=status.HTTP_200_OK)
def edit_plan(plan_id : int,request : schemas.SubscriptionPlan,db : Session = Depends(database.get_db),
              gym_manager : models.User=Depends(get_current_manager)):
    gym = db.query(models.Gym).filter(models.Gym.manager_id == gym_manager.id).first() 
    edit_plan =  db.query(models.SubscriptionPlans).filter(models.SubscriptionPlans.gym_id==gym.id,
                                                           models.SubscriptionPlans.id == plan_id).first()
    if not edit_plan :
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            details = f'there no plans of this id :{plan_id}'
        )        
    edit_plan.name = request.name
    edit_plan.price = request.price
    edit_plan.duration_days = request.duration_days  
    edit_plan.description = request.description
    db.commit()
    db.refresh(edit_plan)
    return {'process':'done'}

@router.delete('/{plan_id}', status_code=status.HTTP_204_NO_CONTENT)
def delete_plan(plan_id: int, db: Session = Depends(database.get_db), gym_manager: models.User = Depends(get_current_manager)):
    gym = db.query(models.Gym).filter(models.Gym.manager_id == gym_manager.id).first()
    if not gym:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='No gym found for this manager')
    
    deleted_plan = db.query(models.SubscriptionPlans).filter(
        models.SubscriptionPlans.gym_id == gym.id,
        models.SubscriptionPlans.id == plan_id
    ).first() 
    
    if not deleted_plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f'there no plans of this id: {plan_id}'
        )
    
    db.delete(deleted_plan)  
    db.commit()
    return None 