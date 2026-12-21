"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  MapPin,
  Filter,
  MapIcon,
  LogOut,
  User
} from "lucide-react"
import GymCard from "@/components/gym-card"
import GymMap from "@/components/gym-map"
import { Gym } from "@/lib/types"

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

const EQUIPMENT_OPTIONS = [
  "Weights",
  "Cardio",
  "Yoga",
  "Pool",
  "CrossFit",
  "Boxing",
  "Pilates",
  "Spa"
]

export default function UserDashboard() {
  const router = useRouter()

  const [gyms, setGyms] = useState<Gym[]>([])
  const [showMap, setShowMap] = useState(false)
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([])
  const [searchDistance, setSearchDistance] = useState(5)
  const [loading, setLoading] = useState(true)
  const [userLocation, setUserLocation] = useState<{
    lat: number
    lng: number
  } | null>(null)

  // Get user location
  useEffect(() => {
    if (!navigator.geolocation) {
      setUserLocation({
        lat: 36.7538,
        lng: 3.0588
      })
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        })
      },
      (error) => {
        console.error("Geolocation error:", error)

        // Default location: Algiers
        setUserLocation({
          lat: 36.7538,
          lng: 3.0588
        })
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000
      }
    )
  }, [])

  // Fetch gyms from backend
  useEffect(() => {
    if (!userLocation) return

    const fetchGyms = async () => {
      setLoading(true)

      try {
        const res = await fetch(
          `${API_BASE_URL}/gyms/search?lat=${userLocation.lat}&lng=${userLocation.lng}&radius=50`
        )

        if (!res.ok) {
          throw new Error(`Failed to fetch gyms: ${res.status}`)
        }

        const data = await res.json()

        if (!Array.isArray(data)) {
          throw new Error("Invalid gym data received from server")
        }

        setGyms(data)
      } catch (error) {
        console.error("Failed to load gyms:", error)
        setGyms([])
      } finally {
        setLoading(false)
      }
    }

    fetchGyms()
  }, [userLocation])

  // Filter gyms
  const filteredGyms = gyms.filter((gym) => {
    const hasRequiredEquipment =
      selectedEquipment.length === 0 ||
      selectedEquipment.some((selected) => {
        if (!gym.equipment) return false

        return gym.equipment.some((item) => {
          const equipmentName =
            typeof item === "string" ? item : item.name

          return equipmentName === selected
        })
      })

    const isWithinDistance =
      (gym.distance ?? 0) <= searchDistance

    return hasRequiredEquipment && isWithinDistance
  })

  // Toggle equipment filters
  const toggleEquipment = (equipment: string) => {
    setSelectedEquipment((prev) =>
      prev.includes(equipment)
        ? prev.filter((item) => item !== equipment)
        : [...prev, equipment]
    )
  }

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("access_token")
    localStorage.removeItem("user_type")

    router.push("/login")
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-slate-950">

      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">

          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <MapPin className="w-5 h-5 text-white" />
            </div>

            <span className="text-lg font-bold text-white">
              DZ-Fit
            </span>
          </Link>

          <div className="flex items-center gap-4">

            <Link
              href="/profile"
              className="text-slate-400 hover:text-white transition-colors"
              aria-label="Profile"
            >
              <User className="w-5 h-5" />
            </Link>

            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-red-400 transition-colors"
              aria-label="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>

          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 py-8">

        {/* Page title and view toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">

          <h1 className="text-3xl font-bold text-white">
            Find Your Perfect Gym
          </h1>

          <button
            onClick={() => setShowMap((prev) => !prev)}
            className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
          >
            {showMap ? (
              <>
                <Filter className="w-4 h-4" />
                List View
              </>
            ) : (
              <>
                <MapIcon className="w-4 h-4" />
                Map View
              </>
            )}
          </button>

        </div>

        {/* Filters */}
        {!showMap && (
          <div className="mb-6 bg-slate-800/50 rounded-lg p-4">

            <div className="flex flex-wrap gap-2 mb-4">

              <label className="text-slate-300 text-sm font-medium">
                Equipment:
              </label>

              {EQUIPMENT_OPTIONS.map((eq) => (
                <button
                  key={eq}
                  onClick={() => toggleEquipment(eq)}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                    selectedEquipment.includes(eq)
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                  }`}
                >
                  {eq}
                </button>
              ))}

            </div>

            <div className="flex items-center gap-4">

              <label className="text-slate-300 text-sm font-medium">
                Distance: {searchDistance} km
              </label>

              <input
                type="range"
                min="1"
                max="50"
                value={searchDistance}
                onChange={(e) =>
                  setSearchDistance(Number(e.target.value))
                }
                className="flex-1"
              />

            </div>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-slate-400">
              Loading gyms...
            </div>
          </div>
        ) : (
          <>
            {!showMap ? (

              /* List View */
              <>
                <div className="mb-4 text-slate-400">
                  Found {filteredGyms.length} gym
                  {filteredGyms.length !== 1 ? "s" : ""}
                </div>

                {filteredGyms.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                    {filteredGyms.map((gym) => (
                      <GymCard
                        key={gym.id}
                        gym={gym}
                      />
                    ))}

                  </div>
                ) : (
                  <div className="text-center py-20 text-slate-400">
                    No gyms found matching your criteria.
                    Try adjusting your filters.
                  </div>
                )}
              </>

            ) : (

              /* Map View */
              <div
                className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg overflow-hidden"
                style={{ height: "600px" }}
              >
                <GymMap
                  gyms={filteredGyms}
                  userLocation={userLocation}
                />
              </div>

            )}
          </>
        )}

      </main>
    </div>
  )
}