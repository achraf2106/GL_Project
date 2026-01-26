from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from itsdangerous import URLSafeTimedSerializer, SignatureExpired, BadSignature
from app.config import settings
from app.database import get_db
from app import models, schemas
import random

#verification code
def create_verification_code() -> str:
    """Generate 6-digit verification code"""
    return str(random.randint(100000, 999999))

# Password hashing
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")
# OAuth2 scheme for JWT
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# Token serializer for email verification
serializer = URLSafeTimedSerializer(settings.VERIFICATION_TOKEN_SECRET)


# ==================== PASSWORD FUNCTIONS ====================

def hash_password(password: str) -> str:
    """Hash a plain password"""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash"""
    return pwd_context.verify(plain_password, hashed_password)


# ==================== JWT TOKEN FUNCTIONS ====================

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create JWT access token"""
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    
    return encoded_jwt


def verify_access_token(token: str, credentials_exception) -> schemas.TokenData:
    """Verify and decode JWT token"""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: str = payload.get("sub")
        
        if email is None:
            raise credentials_exception
        
        token_data = schemas.TokenData(email=email)
        return token_data
    
    except JWTError:
        raise credentials_exception


# ==================== EMAIL VERIFICATION TOKEN FUNCTIONS ====================

def create_verification_token(email: str) -> str:
    """Create email verification token (expires in 24h)"""
    token = serializer.dumps(email, salt='email-verify')
    return token


def verify_verification_token(token: str) -> Optional[str]:
    """Verify email verification token and return email"""
    try:
        email = serializer.loads(
            token,
            salt='email-verify',
            max_age=settings.VERIFICATION_TOKEN_EXPIRE_HOURS * 3600  # Convert to seconds
        )
        return email
    except SignatureExpired:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification token has expired"
        )
    except BadSignature:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification token"
        )


# ==================== DEPENDENCY FUNCTIONS ====================

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> models.User:
    """Get current authenticated user from JWT token"""
    print(f"DEBUG: Received token: {token[:20]}..." if token else "DEBUG: No token")
    
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    # Verify token and get email
    token_data = verify_access_token(token, credentials_exception)
    print(f"DEBUG: Token data email: {token_data.email}")
    
    # Get user from database
    user = db.query(models.User).filter(models.User.email == token_data.email).first()
    print(f"DEBUG: User found: {user.email if user else 'None'}, user_type: {user.user_type if user else 'N/A'}")
    
    if user is None:
        raise credentials_exception
    
    if not user.is_verified:
        print(f"DEBUG: User {user.email} not verified")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email not verified"
        )
    
    return user

# oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")  # token endpoint

# def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
#     try:
#         payload = jwt.decode(token, "SECRET_KEY", algorithms=["HS256"])
#         user_id: int = payload.get("user_id")
#         if user_id is None:
#             raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
#         user = db.query(models.User).filter(models.User.id == user_id).first()
#         if user is None:
#             raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
#         return user
#     except JWTError:
#         raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalid")


def get_current_manager(current_user: models.User = Depends(get_current_user)) -> models.User:
    """Ensure current user is a gym manager"""
    if current_user.user_type != "manager":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only gym managers can perform this action"
        )
    return current_user


def get_current_active_user(current_user: models.User = Depends(get_current_user)) -> models.User:
    """Get current active user (can be regular user or manager)"""
    return current_user


