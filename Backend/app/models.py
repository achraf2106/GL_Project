from sqlalchemy import JSON, Column, Float, ForeignKey, Integer, String, Boolean, DateTime, Text, Date, Time, DECIMAL, Table
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


# Junction table for gym memberships
gym_memberships = Table('gym_memberships', Base.metadata,
    Column('user_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
    Column('gym_id', Integer, ForeignKey('gyms.id', ondelete='CASCADE'), primary_key=True),
    Column('joined_at', DateTime, default=datetime.utcnow)
)


class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    user_type = Column(String, nullable=False)  # 'manager' or 'user'
    verification_code = Column(String, nullable=True)
    verification_code_expires = Column(DateTime, nullable=True)
    is_verified = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    managed_gyms = relationship("Gym", back_populates="manager", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="user", cascade="all, delete-orphan")
    memberships = relationship("Gym", secondary=gym_memberships, back_populates="members")


class Gym(Base):
    __tablename__ = "gyms"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    description = Column(Text)
    address = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    phone = Column(String)
    women_only = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Foreign Key
    manager_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    
    # Relationships
    manager = relationship("User", back_populates="managed_gyms")
    photos = relationship("Photo", back_populates="gym", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="gym", cascade="all, delete-orphan")
    members = relationship("User", secondary=gym_memberships, back_populates="memberships")
    equipment = relationship("Equipment", back_populates="gym", cascade="all, delete-orphan")
    subscription_plans = relationship("SubscriptionPlans", back_populates="gym", cascade="all, delete-orphan")
    opening_hours = relationship("OpeningHours", back_populates="gym", cascade="all, delete-orphan")
    class_schedules = relationship("ClassSchedule", back_populates="gym", cascade="all, delete-orphan")
    services = relationship("Services", back_populates="gym", cascade="all, delete-orphan")


class Review(Base):
    __tablename__ = "reviews"
    
    id = Column(Integer, primary_key=True, index=True)
    gym_id = Column(Integer, ForeignKey('gyms.id', ondelete='CASCADE'), nullable=False)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    rating = Column(Integer, nullable=False)
    detailed_ratings = Column(JSON, nullable=True)  
    comment = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    gym = relationship("Gym", back_populates="reviews")
    user = relationship("User", back_populates="reviews")


class Photo(Base):
    __tablename__ = "photos"
    
    id = Column(Integer, primary_key=True, index=True)
    url = Column(String, nullable=False)  
    gym_id = Column(Integer, ForeignKey('gyms.id', ondelete='CASCADE'), nullable=False)
    public_id = Column(String, nullable=True)  

    
    # Relationships
    gym = relationship("Gym", back_populates="photos")


class Equipment(Base):
    __tablename__ = "equipment"
    
    id = Column(Integer, primary_key=True, index=True)
    gym_id = Column(Integer, ForeignKey('gyms.id', ondelete='CASCADE'), nullable=False)
    name = Column(String, nullable=False)
    category = Column(String)
    description = Column(Text)
    
    # Relationships
    gym = relationship("Gym", back_populates="equipment")


class SubscriptionPlans(Base):
    __tablename__ = "subscription_plans"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    price = Column(DECIMAL, nullable=False)
    duration_days = Column(Integer, nullable=False)
    description = Column(Text)
    gym_id = Column(Integer, ForeignKey('gyms.id', ondelete='CASCADE'), nullable=False)
    
    # Relationships
    gym = relationship("Gym", back_populates="subscription_plans")


class OpeningHours(Base):
    __tablename__ = "opening_hours"
    
    id = Column(Integer, primary_key=True, index=True)
    open_time = Column(Time, nullable=False)
    close_time = Column(Time, nullable=False)
    day_of_week = Column(Integer, nullable=False)  # 0=Monday, 6=Sunday
    is_closed = Column(Boolean, default=False)
    gym_id = Column(Integer, ForeignKey('gyms.id', ondelete='CASCADE'), nullable=False)
    
    # Relationships
    gym = relationship("Gym", back_populates="opening_hours")


class Classe(Base):
    __tablename__ = 'classes'
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    description = Column(Text)
    
    # Relationships
    schedules = relationship("ClassSchedule", back_populates="classe", cascade="all, delete-orphan")


class ClassSchedule(Base):
    __tablename__ = 'class_schedules'
    
    id = Column(Integer, primary_key=True, index=True)
    day_of_week = Column(Integer, nullable=False)  # 0=Monday, 6=Sunday
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    instructor = Column(String)
    gym_id = Column(Integer, ForeignKey('gyms.id', ondelete='CASCADE'), nullable=False)
    class_id = Column(Integer, ForeignKey('classes.id', ondelete='CASCADE'), nullable=False)
    
    # Relationships
    gym = relationship("Gym", back_populates="class_schedules")
    classe = relationship("Classe", back_populates="schedules")


class Services(Base):
    __tablename__ = 'services'
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    description = Column(Text)
    gym_id = Column(Integer, ForeignKey('gyms.id', ondelete='CASCADE'), nullable=False)
    
    # Relationships
    gym = relationship("Gym", back_populates="services")