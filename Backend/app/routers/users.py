from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import timedelta, datetime
import traceback

from app import models, schemas
from app.database import get_db
from app.security import (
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
    """
    Register a new user (manager or regular user)
    - Hashes password
    - Creates user with is_verified=False
    - Sends 6-digit verification code via email
    """
    
    try:
        # Check if username already exists
        existing_username = db.query(models.User).filter(models.User.username == user.username).first()
        if existing_username:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already registered"
            )
        
        # Check if email already exists
        existing_email = db.query(models.User).filter(models.User.email == user.email).first()
        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Generate 6-digit verification code
        verification_code = create_verification_code()
        code_expires_at = datetime.utcnow() + timedelta(hours=1)  # Expires in 1 hour
        
        # Create new user
        hashed_pw = hash_password(user.password)
        
        new_user = models.User(
            username=user.username,
            email=user.email,
            hashed_password=hashed_pw,
            user_type=user.user_type,
            is_verified=False,
            verification_code=verification_code,
            code_expires_at=code_expires_at
        )
        
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        
        print("✅ User saved to database successfully")
        print(f"🔢 Verification code: {verification_code}")
        
        # Send verification email with code
        print("📧 Attempting to send verification email...")
        try:
            await send_verification_email(
                email=user.email,
                code=verification_code,  # Send code instead of token
                username=user.username
            )
            print("✅ Verification email sent successfully")
        except Exception as email_error:
            error_msg = str(email_error)
            print(f"⚠️  Email sending failed: {error_msg}")
            if "SMTP not configured" in error_msg:
                print("💡 To enable email: Configure SMTP settings in .env file")
            else:
                print(f"📍 Email error traceback: {traceback.format_exc()}")
            return {
                "message": f"User registered successfully! Your verification code is: {verification_code}",
                "verification_code": verification_code,
                "note": "Email sending is disabled. Use the code above to verify your account."
            }
        
        return {"message": "User registered successfully! Please check your email for the verification code."}
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Registration error: {str(e)}")
        print(f"📍 Full traceback: {traceback.format_exc()}")
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}"
        )


@router.post("/verify-code", response_model=schemas.MessageResponse)
def verify_code(email: str, code: str, db: Session = Depends(get_db)):
    """
    Verify user email using 6-digit code
    - Checks code validity and expiration
    - Updates user.is_verified to True
    """
    
    # Get user
    user = db.query(models.User).filter(models.User.email == email).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    if user.is_verified:
        return {"message": "Email already verified. You can now login!"}
    
    # Check code validity
    if user.verification_code != code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification code"
        )
    
    # Check code expiration
    if datetime.utcnow() > user.code_expires_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification code has expired. Please request a new one."
        )
    
    # Verify user
    user.is_verified = True
    user.verification_code = None  # Clear code after use
    user.code_expires_at = None
    db.commit()
    
    return {"message": "Email verified successfully! You can now login."}


@router.post("/resend-code", response_model=schemas.MessageResponse)
async def resend_verification_code(
    request: schemas.EmailVerificationRequest,
    db: Session = Depends(get_db)
):
    """
    Resend verification code
    - For users who lost or didn't receive the code
    """
    
    # Get user
    user = db.query(models.User).filter(models.User.email == request.email).first()
    
    if not user:
        return {"message": "If the email exists, a verification code has been sent."}
    
    if user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already verified"
        )
    
    # Generate new code
    verification_code = create_verification_code()
    user.verification_code = verification_code
    user.code_expires_at = datetime.utcnow() + timedelta(hours=1)
    db.commit()
    
    # Send verification email
    await send_verification_email(
        email=user.email,
        code=verification_code,
        username=user.username
    )
    
    return {"message": "If the email exists, a verification code has been sent."}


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


@router.get("/me", response_model=schemas.UserResponse)
def get_current_user_info(current_user: models.User = Depends(get_current_user)):
    """
    Get current authenticated user information
    - Protected route (requires JWT token)
    """
    return current_user