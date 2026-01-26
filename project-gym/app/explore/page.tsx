"use client"

import { useState, useEffect, useMemo } from "react"
import dynamic from "next/dynamic"
import { MapPin, Navigation, LogOut, Search, Loader2, User } from "lucide-react"
import GymList from "@/components/gym-list"
import GymFilters, { FilterState } from "@/components/gym-filters"
import { Gym } from "@/lib/types"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { geocodeAddress } from "@/lib/geocoding"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'


const GymMap = dynamic(() => import("@/components/gym-map"), {
    ssr: false,
    loading: () => (
        <div className="w-full h-full bg-slate-900 flex items-center justify-center text-slate-500">
            Loading Map...
        </div>
    ),
})

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371 // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1)
    const dLon = deg2rad(lon2 - lon1)
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    const d = R * c // Distance in km
    return d
}

function deg2rad(deg: number) {
    return deg * (Math.PI / 180)
}

export default function ExplorePage() {
    const router = useRouter()
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [gyms, setGyms] = useState<Gym[]>([])
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)
    const [searchQuery, setSearchQuery] = useState("")
    const [addressQuery, setAddressQuery] = useState("")
    const [isGeocoding, setIsGeocoding] = useState(false)
    const [filters, setFilters] = useState<FilterState>({
        services: [],
        equipment: [],
        maxPrice: null,
        openNow: false,
        classType: null,
        classDay: null,
        classTime: null,
    })
    const [locationError, setLocationError] = useState<string | null>(null)

    // Check authentication on mount and fetch gyms
    useEffect(() => {
        const authStatus = localStorage.getItem("isAuthenticated")
        if (authStatus === "true") {
            setIsAuthenticated(true)
            // Fetch gyms from backend
            // Fetch gyms from backend
            fetchGyms()
        } else {
            router.push("/login")
        }
        setIsLoading(false)
    }, [router])

    // Fetch gyms from backend
    const fetchGyms = async (lat?: number, lng?: number) => {
        try {
            // Fetch ALL gyms initially so we don't filter out distant ones
            const response = await fetch(`${API_BASE_URL}/gyms/?skip=0&limit=100`)
            if (response.ok) {
                const data = await response.json()
                setGyms(data)
            }
        } catch (error) {
            console.error('Error fetching gyms:', error)
        }
    }

    // Update gyms when user location changes
    useEffect(() => {
        if (userLocation) {
            fetchGyms()
        }
    }, [userLocation])    // Get user location on mount
    useEffect(() => {
        if ("geolocation" in navigator && isAuthenticated) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setUserLocation({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    })
                },
                (error) => {
                    console.warn("Geolocation error:", error.message)
                    let errorMessage = "Could not get your location."
                    if (error.code === error.PERMISSION_DENIED) {
                        errorMessage = "Location access denied. Please enable permissions to see gyms near you."
                    } else if (error.code === error.POSITION_UNAVAILABLE) {
                        errorMessage = "Location information is unavailable."
                    } else if (error.code === error.TIMEOUT) {
                        errorMessage = "The request to get user location timed out."
                    }
                    setLocationError(errorMessage)
                }
            )
        } else if (!isAuthenticated) {
            setLocationError("Geolocation is not supported by your browser.")
        }
    }, [isAuthenticated])

    const handleAddressSearch = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!addressQuery.trim()) return

        setIsGeocoding(true)
        setLocationError(null)

        const result = await geocodeAddress(addressQuery)

        if (result) {
            setUserLocation({ lat: result.lat, lng: result.lng })
            setAddressQuery(result.displayName) // Update input with full address
        } else {
            setLocationError("Address not found. Please try a different location.")
        }

        setIsGeocoding(false)
    }

    // Filter and sort gyms (from state, which is fetched from backend)
    const filteredGyms = useMemo(() => {
        let result = gyms.map((gym) => {
            // Calculate distance if user location is available
            if (userLocation) {
                return {
                    ...gym,
                    distance: calculateDistance(userLocation.lat, userLocation.lng, gym.latitude, gym.longitude),
                }
            }
            return { ...gym, distance: 0 } // Default distance if no location
        })

        // Filter by search query
        if (searchQuery) {
            const query = searchQuery.toLowerCase()
            result = result.filter(
                (gym) =>
                    gym.name.toLowerCase().includes(query) ||
                    gym.address.toLowerCase().includes(query) ||
                    (gym.description?.toLowerCase().includes(query) ?? false)
            )
        }

        // Sort by distance
        result.sort((a: Gym, b: Gym) => (a.distance || 0) - (b.distance || 0))

        return result
    }, [gyms, searchQuery, userLocation])

    const handleLogout = () => {
        localStorage.removeItem("isAuthenticated")
        router.push("/")
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="text-white">Loading...</div>
            </div>
        )
    }

    if (!isAuthenticated) {
        return null
    }

    return (
        <div className="flex h-screen bg-slate-950 overflow-hidden">
            {/* Sidebar */}
            <div className="w-full md:w-[450px] flex flex-col border-r border-slate-800 bg-slate-900/50 backdrop-blur z-10">
                {/* Header */}
                <div className="p-4 border-b border-slate-800">
                    <div className="flex items-center justify-between mb-4">
                        <Link href="/explore" className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                                <MapPin className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-xl font-bold text-white">DZ-Fit</span>
                        </Link>
                        <div className="flex items-center gap-2">
                            {userLocation ? (
                                <span className="text-xs text-emerald-500 flex items-center gap-1">
                                    <Navigation className="w-3 h-3" /> Location Active
                                </span>
                            ) : (
                                <button
                                    onClick={() => {
                                        navigator.geolocation.getCurrentPosition(
                                            (position) => {
                                                setUserLocation({
                                                    lat: position.coords.latitude,
                                                    lng: position.coords.longitude,
                                                })
                                                setLocationError(null)
                                            },
                                            (error) => setLocationError("Please enable location access.")
                                        )
                                    }}
                                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                                >
                                    <Navigation className="w-3 h-3" /> Enable Location
                                </button>
                            )}
                            {/* 👇 THIS IS THE NEW PROFILE BUTTON 👇 */}
                            <Link href="/profile">
                                <button className="text-xs text-slate-400 hover:text-white flex items-center gap-1" title="Profile">
                                    <User className="w-3 h-3" />
                                </button>
                            </Link>
                            {/* 👆 NEW PROFILE BUTTON ENDS HERE 👆 */}
                            <button
                                onClick={handleLogout}
                                className="text-xs text-slate-400 hover:text-red-400 flex items-center gap-1"
                                title="Se déconnecter"
                            >
                                <LogOut className="w-3 h-3" />
                            </button>
                        </div>
                    </div>

                    {/* Address Search */}
                    <form onSubmit={handleAddressSearch} className="mb-4 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            value={addressQuery}
                            onChange={(e) => setAddressQuery(e.target.value)}
                            placeholder="Enter a location (e.g., Hydra, Algiers)"
                            className="w-full bg-slate-800 border border-slate-700 text-white pl-9 pr-10 py-2 rounded-lg focus:outline-none focus:border-emerald-500 text-sm"
                        />
                        {isGeocoding && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                <Loader2 className="w-4 h-4 text-emerald-500 animate-spin" />
                            </div>
                        )}
                    </form>

                    <GymFilters onSearchChange={setSearchQuery} onFilterChange={setFilters} />
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
                    {locationError && (
                        <div className="bg-amber-500/10 text-amber-500 p-3 rounded-lg text-sm mb-4 border border-amber-500/20">
                            {locationError}
                        </div>
                    )}
                    <GymList gyms={filteredGyms} />
                </div>
            </div>

            {/* Map */}
            <div className="hidden md:block flex-1 relative">
                <GymMap gyms={filteredGyms} userLocation={userLocation} />
            </div>
        </div>
    )
}
