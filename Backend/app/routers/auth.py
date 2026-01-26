from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import traceback
import random

from app import models, schemas
from app.database import get_db
from app.security import (
    get_current_manager,
    hash_password, 
    verify_password, 
    create_access_token,
    create_verification_code,
    get_current_user
)
from app.email import send_verification_email
from app.config import settings

router = APIRouter()

@router.post("/register", response_model=schemas.MessageResponse, status_code=status.HTTP_201_CREATED)
async def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    try:
        

        # Check if username exists
        existing_username = db.query(models.User).filter(models.User.username == user.username).first()
        if existing_username:
            raise HTTPException(status_code=400, detail="Username already taken")
        
        # Check if email exists
        existing_email = db.query(models.User).filter(models.User.email == user.email).first()
        if existing_email:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Generate 6-digit verification code
        verification_code = str(random.randint(100000, 999999))
        code_expires = datetime.utcnow() + timedelta(hours=24)
        
        # Create new user WITH verification code
        hashed_pw = hash_password(user.password)
        
        new_user = models.User(
            username=user.username,
            email=user.email,
            hashed_password=hashed_pw,
            user_type=user.user_type,
            is_verified=False,
            verification_code=verification_code,  # ADD THIS
            verification_code_expires=code_expires  # ADD THIS
        )
        
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        
        print(f"✅ User saved with code: {verification_code}")
        
        # Send verification email
        try:
            await send_verification_email(
                email=user.email,
                code=verification_code,  # Pass the code, not token
                username=user.username
            )
            print("✅ Verification email sent successfully")
        except Exception as email_error:
            error_msg = str(email_error)
            print(f"⚠️  Email sending failed: {error_msg}")
            if "SMTP not configured" in error_msg:
                print("💡 To enable email: Configure SMTP settings in .env file")
            return {
                "message": f"User registered successfully! Your verification code is: {verification_code}",
                "verification_code": verification_code,
                "note": "Email sending is disabled. Use the code above to verify your account."
            }
        
        return {"message": "User registered successfully! Please check your email for verification code."}
    
    except Exception as e:
        print(f"❌ Registration error: {str(e)}")
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}"
        )

# In auth.py
@router.post("/register-gym", response_model=schemas.MessageResponse, status_code=status.HTTP_201_CREATED)
async def register_gym(
    gym_data: schemas.GymCreate,
    current_user: models.User = Depends(get_current_manager),
    db: Session = Depends(get_db)
):
    # Check if user is a manager
    if current_user.user_type != "manager":
        raise HTTPException(status_code=403, detail="Only managers can create gyms")
    
    # Create gym
    new_gym = models.Gym(
        name=gym_data.name,
        address=gym_data.address,
        latitude=gym_data.latitude,
        longitude=gym_data.longitude,
        phone=gym_data.phone,
        email=gym_data.email,
        description=gym_data.description,
        manager_id=current_user.id
    )
    
    db.add(new_gym)
    db.commit()
    
    return {"message": "Gym created successfully", "gym_id": new_gym.id}

@router.post("/verify-code", response_model=schemas.MessageResponse)
def verify_code(request: schemas.VerifyCodeRequest, db: Session = Depends(get_db)):
    """
    Verify user email using 6-digit code
    - Checks if code matches and is not expired
    - Updates user.is_verified to True
    """
    
    # Get user
    user = db.query(models.User).filter(models.User.email == request.email).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    if user.is_verified:
        return {"message": "Email already verified. You can now login!"}
    
    # Check if code exists
    if not user.verification_code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No verification code found. Please request a new one."
        )
    
    # Check if code expired
    if user.verification_code_expires < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification code expired. Please request a new one."
        )
    
    # Check if code matches
    if user.verification_code != request.code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification code"
        )
    
    # Verify user
    user.is_verified = True
    user.verification_code = None  # Clear the code after successful verification
    user.verification_code_expires = None
    db.commit()
    
    return {"message": "Email verified successfully! You can now login."}


@router.post("/login", response_model=schemas.Token)
def login(user_credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    """
    Login endpoint
    - Verifies credentials
    - Checks if email is verified
    - Returns JWT access token
    """
    
    # Get user by email
    user = db.query(models.User).filter(models.User.email == user_credentials.email).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    # Verify password
    if not verify_password(user_credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    # Check if email is verified
    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email before logging in"
        )
    
    # Create access token
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email},
        expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/resend-verification", response_model=schemas.MessageResponse)
async def resend_verification(
    request: schemas.EmailVerificationRequest,
    db: Session = Depends(get_db)
):
    """
    Resend verification code
    - Generates new 6-digit code
    - Updates expiration time
    - Sends new email
    """
    
    # Get user
    user = db.query(models.User).filter(models.User.email == request.email).first()
    
    # Don't reveal if user exists (security best practice)
    if not user:
        return {"message": "If the email exists, a verification code has been sent."}
    
    if user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already verified"
        )
    
    # Generate new verification code
    verification_code = create_verification_code()
    user.verification_code = verification_code
    user.verification_code_expires = datetime.utcnow() + timedelta(hours=settings.VERIFICATION_TOKEN_EXPIRE_HOURS)
    db.commit()
    
    # Send verification email
    await send_verification_email(
        email=user.email,
        code=verification_code,
        username=user.username
    )
    
    return {"message": "If the email exists, a verification code has been sent."}


@router.get("/me", response_model=schemas.UserResponse)
def get_current_user_info(current_user: models.User = Depends(get_current_user)):
    """
    Get current authenticated user information
    - Protected route (requires JWT token)
    """
    return current_user

@router.put("/profile", response_model=schemas.UserResponse)
def update_profile(
    profile_update: schemas.UserProfileUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update current user's profile information
    - Updates name, phone, bio, etc.
    - Requires authentication
    """
    
    # Update only the fields that were provided
    update_data = profile_update.dict(exclude_unset=True)
    
    for field, value in update_data.items():
        setattr(current_user, field, value)
    
    db.commit()
    db.refresh(current_user)
    
    return current_user