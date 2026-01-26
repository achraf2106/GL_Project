from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import httpx
import asyncio

router = APIRouter(prefix="/geocoding", tags=["Geocoding"])

NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org"
GEOCODING_TIMEOUT = 30.0  
MAX_RETRIES = 3


async def geocode_with_retry(
    address: str,
    country: str,
    retries: int = MAX_RETRIES
):
    """
    Helper function to geocode with retry logic
    """
    for attempt in range(retries):
        try:
            async with httpx.AsyncClient() as client:
                params = {
                    "q": address,
                    "format": "json",
                    "addressdetails": "1",
                    "limit": "1",
                    "countrycodes": country,
                }
                
                response = await client.get(
                    f"{NOMINATIM_BASE_URL}/search",
                    params=params,
                    headers={"User-Agent": "DZ-Fit-App/1.0"},
                    timeout=GEOCODING_TIMEOUT
                )
                
                if response.status_code != 200:
                    if attempt < retries - 1:
                        await asyncio.sleep(2 ** attempt)  # Exponential backoff
                        continue
                    raise HTTPException(
                        status_code=500,
                        detail="Geocoding service unavailable"
                    )
                
                data = response.json()
                
                if not data or len(data) == 0:
                    raise HTTPException(
                        status_code=404,
                        detail="Address not found"
                    )
                
                result = data[0]
                return {
                    "lat": float(result["lat"]),
                    "lng": float(result["lon"]),
                    "display_name": result.get("display_name", address),
                    "address": result.get("address", {})
                }
        
        except httpx.TimeoutException:
            if attempt < retries - 1:
                await asyncio.sleep(2 ** attempt)
                continue
            raise HTTPException(
                status_code=504,
                detail="Geocoding service timeout after multiple attempts"
            )
        except HTTPException:
            raise
        except Exception as e:
            if attempt < retries - 1:
                await asyncio.sleep(2 ** attempt)
                continue
            raise HTTPException(
                status_code=500,
                detail=f"Geocoding error: {str(e)}"
            )


@router.get("/geocode")
async def geocode_address(
    address: str = Query(..., description="Address to geocode"),
    country: str = Query("dz", description="Country code (default: dz for Algeria)")
):
    """
    Convert an address to GPS coordinates using Nominatim (OpenStreetMap)
    """
    return await geocode_with_retry(address, country)


@router.get("/reverse")
async def reverse_geocode(
    lat: float = Query(..., description="Latitude"),
    lng: float = Query(..., description="Longitude")
):
    """
    Convert GPS coordinates to an address (reverse geocoding)
    """
    try:
        async with httpx.AsyncClient() as client:
            params = {
                "lat": str(lat),
                "lon": str(lng),
                "format": "json",
                "addressdetails": "1",
            }
            
            response = await client.get(
                f"{NOMINATIM_BASE_URL}/reverse",
                params=params,
                headers={"User-Agent": "DZ-Fit-App/1.0"},
                timeout=10.0
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=500,
                    detail="Reverse geocoding service unavailable"
                )
            
            data = response.json()
            
            if not data or "error" in data:
                raise HTTPException(
                    status_code=404,
                    detail="Address not found for these coordinates"
                )
            
            return {
                "display_name": data.get("display_name", ""),
                "address": data.get("address", {})
            }
    
    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="Reverse geocoding service timeout"
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Reverse geocoding error: {str(e)}"
        )
