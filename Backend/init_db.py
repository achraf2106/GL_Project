"""
Initialize database - creates all tables from models
Run this after dropping/recreating the database
"""
from app.database import engine, Base
import app.models  # Import all models

def init_database():
    """Create all tables"""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created successfully!")

if __name__ == "__main__":
    init_database()
