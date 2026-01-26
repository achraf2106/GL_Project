from app.database import SessionLocal
from app import models

db = SessionLocal()

print("--- USERS ---")
users = db.query(models.User).all()
for u in users:
    print(f"ID: {u.id} | Name: {u.username} | Email: {u.email} | Type: {u.user_type}")

print("\n--- GYMS ---")
gyms = db.query(models.Gym).all()
for g in gyms:
    print(f"ID: {g.id} | Name: {g.name} | ManagerID: {g.manager_id}")

db.close()
