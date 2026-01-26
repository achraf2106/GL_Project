from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import (
    auth,
    gyms,
    users,
    reviews,
    membership,
    subplan,
    classes,
    services,
    geocoding,
    favorites,
)

app = FastAPI(
    title="DZ-Fit API",
    description="Backend API for DZ-Fit - Smart Gym Directory",
    version="1.0.0",
)

# Debug: Check Secret Key (Removed for production)

# CORS Configuration - This MUST be the FIRST middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows any port to connect
    allow_credentials=True,
    allow_methods=["*"], 
    allow_headers=["*"], # Allows all headers (Prevents "Preflight" errors)
)

# Include all routers
app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/users", tags=["Users"])
app.include_router(gyms.router, prefix="/gyms", tags=["Gyms"])
app.include_router(reviews.router, prefix="/reviews", tags=["Reviews"])
app.include_router(membership.router, prefix="/memberships", tags=["Memberships"])
app.include_router(subplan.router, prefix="/gyms/subscriptionplans", tags=["Subscription Plans"])
app.include_router(classes.router, prefix="/gyms/classes", tags=["Classes"])
app.include_router(services.router, prefix="/gyms/services", tags=["Services"])
app.include_router(geocoding.router, tags=["Geocoding"])
app.include_router(favorites.router)


@app.get("/")
def root():
    return {
        "message": "Welcome to DZ-Fit API 🏋️",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}