from app.database import SessionLocal
from app import models

db = SessionLocal()

# Get the gym
gym = db.query(models.Gym).filter(models.Gym.manager_id == 10).first()

if gym:
    print(f"Found orphaned gym: {gym.name} (Manager: {gym.manager_id})")
    
    # Get the likely current user (ID 11 or explicitly my name)
    # Assuming ID 11 based on previous output
    new_manager = db.query(models.User).filter(models.User.id == 11).first()
    
    if new_manager:
        print(f"Transferring to user: {new_manager.username} (ID: 11)")
        gym.manager_id = 11
        db.commit()
        print("✅ Gym transferred successfully!")
    else:
        print("❌ Target user 11 not found.")
else:
    print("❌ No gym found for manager 10.")

db.close()
