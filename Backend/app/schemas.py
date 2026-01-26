from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional,List
from datetime import datetime,time
from typing import List
from decimal import Decimal



# ==================== AUTH SCHEMAS ====================

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8)
    user_type: str = Field(..., pattern="^(user|manager)$")
    
    @validator('username')
    def username_alphanumeric(cls, v):
        assert v.replace('_', '').isalnum(), 'Username must be alphanumeric'
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    email: Optional[str] = None


class UserResponse(BaseModel):
    id: int
    username: str
    email: EmailStr
    user_type: str
    is_verified: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class VerifyCodeRequest(BaseModel):
    email: EmailStr
    code: str

class VerifyCodeResponse(BaseModel):
    message: str
    
class EmailVerificationRequest(BaseModel):
    email: EmailStr


class MessageResponse(BaseModel):
    message: str

class VerifyCodeRequest(BaseModel):
    email: EmailStr
    code: str = Field(..., min_length=6, max_length=6)

# ==================== user SCHEMAS ====================
class UserBase(BaseModel):
    username: str
    email: EmailStr

class UserCreate(UserBase):
    password: str = Field(..., min_length=8)
    user_type: str = Field(..., pattern="^(manager|user)$")


class UserUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=50)
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(None, min_length=8)

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    user_type: str
    is_verified: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


# ============= Gym Schemas =============
class GymBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    address: str = Field(..., min_length=1)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    phone: Optional[str] = None
    opening_hours: Optional[str] = None  # JSON string
    photos: Optional[str] = None  # JSON string
    women_only: bool = False
    equipment: Optional[List[str]] = None  # ADD THIS
    services: Optional[List[str]] = None 

class GymCreate(GymBase):
    pass

class GymUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    phone: Optional[str] = None
    women_only: Optional[bool] = None
    equipment: Optional[List[str]] = None  
    services: Optional[List[str]] = None   

class GymResponse(BaseModel):
    id: int
    name: str
    address: str
    latitude: float
    longitude: float
    description: Optional[str] = None
    phone: str
    women_only: bool = False
    equipment: Optional[List[str]] = [] 
    services: Optional[List[str]] = []   
    distance: Optional[float] = None
    rating: Optional[float] = None
    reviews: Optional[int] = None
    image: Optional[str] = None
    
    class Config:
        from_attributes = True



class GymDetailResponse(GymResponse):
    manager: UserResponse
    reviews: List["ReviewResponse"] = []
    equipment: List["EquipmentResponse"] = []
    photos: List["PhotoResponse"] = []
    
    class Config:
        from_attributes = True


# ============= Review Schemas =============
class ReviewBase(BaseModel):
    overall_rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None

class DetailedRatings(BaseModel):
    cleanliness: int = Field(ge=1, le=5)
    equipment: int = Field(ge=1, le=5)
    staff: int = Field(ge=1, le=5)
    atmosphere: int = Field(ge=1, le=5)
    value: int = Field(ge=1, le=5)

class ReviewCreate(BaseModel):
    rating: float = Field(ge=1, le=5)  # This will be the average
    comment: str
    detailed_ratings: Optional[DetailedRatings] = None  

class ReviewUpdate(BaseModel):
    overall_rating: Optional[int] = Field(None, ge=1, le=5)
    comment: Optional[str] = None

class ReviewResponse(ReviewBase):
    review_id: int
    gym_id: int
    user_id: int
    user: Optional[dict] = None 
    created_at: datetime
    updated_at: datetime
    user: UserResponse
    detailed_ratings: Optional[dict] = None 

    
    class Config:
        from_attributes = True


# ============= Equipment Schemas =============
class EquipmentBase(BaseModel):
    name: str = Field(..., min_length=1)
    category: Optional[str] = None
    description: Optional[str] = None

class EquipmentCreate(EquipmentBase):
    pass

class EquipmentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1)
    category: Optional[str] = None
    description: Optional[str] = None

class EquipmentResponse(EquipmentBase):
    equipment_id: int
    gym_id: int
    
    class Config:
        from_attributes = True


# ============= Photo Schemas =============
class PhotoBase(BaseModel):
    photo_url: str = Field(..., min_length=1)

class PhotoCreate(PhotoBase):
    pass

class PhotoResponse(BaseModel):
    id: int
    url: str
    public_id: Optional[str] = None
    caption: Optional[str] = None
    gym_id: int
    
    class Config:
        from_attributes = True


# Update forward references
GymDetailResponse.model_rebuild()

 #---------------- SUBSCRIPTION ----------------
class SubscriptionPlan(BaseModel):
    name: str = Field(..., pattern="^(normal|gold|premium)$")
    price: Decimal
    duration_days: int
    description: Optional[str] = None

class SubscriptionPlanResponse(BaseModel):
    name: str
    price: Decimal
    duration_days: int
    description: Optional[str] = None
    created_at: datetime

    class Config:
      from_attributes = True  
# ---------------- CLASS ----------------
class Classe(BaseModel):
    name: str
    duration_minutes: int
    description: Optional[str] = None

class ClassSchedule(BaseModel):
    name : str
    week_days: List[int]  
    start_time: time
    end_time: time

    @validator("week_days")
    def validate_days(cls, v):
        if not all(0 <= day <= 6 for day in v):
            raise ValueError("week_days must be between 0 and 6")
        return v

    @validator("end_time")
    def validate_time(cls, v, values):
        if "start_time" in values and v <= values["start_time"]:
            raise ValueError("end_time must be after start_time")
        return v

class ClassScheduleResponse(BaseModel):
    week_days: List[int]
    start_time: time
    end_time: time

    class Config:
        from_attributes = True

class ClassWithSchedulesResponse(BaseModel):
    name: str
    duration_minutes: int
    description: Optional[str]
    schedules: ClassScheduleResponse

    class Config:
        from_attributes = True

# ---------------- SERVICE ----------------
class Service(BaseModel):
    name: str
    category: str
    description: Optional[str] = None

class ServiceResponse(BaseModel):
    name: str
    category: str
    description: Optional[str]

    class Config:
        from_attributes = True
class UserProfileUpdate(BaseModel):
    username: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    
    class Config:
        from_attributes = True