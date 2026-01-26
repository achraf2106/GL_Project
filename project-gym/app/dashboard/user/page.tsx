"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { MapPin, Filter, MapIcon, MapPinIcon, LogOut, User } from "lucide-react"
import GymCard from "@/components/gym-card"
import GymMap from "@/components/gym-map"
import { Gym } from "@/lib/types"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function UserDashboard() {
  const router = useRouter()
  const [gyms, setGyms] = useState<Gym[]>([])
  const [showMap, setShowMap] = useState(false)
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([])
  const [searchDistance, setSearchDistance] = useState(5)
  const [loading, setLoading] = useState(true)
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)

  const equipment = ["Weights", "Cardio", "Yoga", "Pool", "CrossFit", "Boxing", "Pilates", "Spa"]

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          })
        },
        () => {
          // Default to Algiers if geolocation fails
          setUserLocation({ lat: 36.7538, lng: 3.0588 })
        }
      )
    } else {
      // Default to Algiers if geolocation not supported
      setUserLocation({ lat: 36.7538, lng: 3.0588 })
    }
  }, [])

  // Fetch from backend
  useEffect(() => {
    if (!userLocation) return

    const fetchGyms = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/gyms/search?lat=${userLocation.lat}&lng=${userLocation.lng}&radius=50`)
        if (res.ok) {
          const data = await res.json()
          setGyms(data)
        }
      } catch (err) {
        console.error("Failed to load gyms", err)
      } finally {
        setLoading(false)
      }
    }

    fetchGyms()
  }, [userLocation])

  const filteredGyms = gyms.filter((gym) => {
    const hasRequiredEquipment =
      selectedEquipment.length === 0 ||
      selectedEquipment.some((eq) => {
        if (!gym.equipment) return false
        // Handle both string[] and object[] formats
        return gym.equipment.some((e) => {
          if (typeof e === 'string') {
            return e === eq
          } else {
            return e.name === eq
          }
        })
      })

    const isWithinDistance = (gym.distance ?? 0) <= searchDistance
    return hasRequiredEquipment && isWithinDistance
  })

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">DZ-Fit</span>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            <Link href="/profile">
              <button className="text-slate-400 hover:text-white transition-colors">
                <User className="w-5 h-5" />
              </button>
            </Link>
            <button 
              onClick={() => {
                localStorage.removeItem('token')
                localStorage.removeItem('access_token')
                localStorage.removeItem('user_type')
                router.push('/login')
              }}
              className="text-slate-400 hover:text-red-400 transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-white">Find Your Perfect Gym</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowMap(!showMap)}
              className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
            >
              {showMap ? (
                <>
                  <Filter className="w-4 h-4" /> List View
                </>
              ) : (
                <>
                  <MapIcon className="w-4 h-4" /> Map View
                </>
              )}
            </button>
          </div>
        </div>

        {/* Filters */}
        {!showMap && (
          <div className="mb-6 bg-slate-800/50 rounded-lg p-4">
            <div className="flex flex-wrap gap-2 mb-4">
              <label className="text-slate-300 text-sm font-medium">Equipment:</label>
              {equipment.map((eq) => (
                <button
                  key={eq}
                  onClick={() => {
                    setSelectedEquipment(prev =>
                      prev.includes(eq) ? prev.filter(e => e !== eq) : [...prev, eq]
                    )
                  }}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                    selectedEquipment.includes(eq)
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {eq}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4">
              <label className="text-slate-300 text-sm font-medium">Distance: {searchDistance} km</label>
              <input
                type="range"
                min="1"
                max="50"
                value={searchDistance}
                onChange={(e) => setSearchDistance(Number(e.target.value))}
                className="flex-1"
              />
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-slate-400">Loading gyms...</div>
          </div>
        ) : !showMap ? (
          <>
            <div className="mb-4 text-slate-400">
              {`Found ${filteredGyms.length} gym${filteredGyms.length !== 1 ? "s" : ""}`}
            </div>

            {filteredGyms.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredGyms.map((gym) => (
                  <GymCard key={gym.id} gym={gym} />
                ))}
              </div>
            ) : (
              <div className="text-center py-20 text-slate-400">
                No gyms found matching your criteria. Try adjusting your filters.
              </div>
            )}
          </>
        ) : (
          <div
            className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg overflow-hidden"
            style={{ height: "600px" }}
          >
            <GymMap gyms={filteredGyms} userLocation={userLocation} />
          </div>
        )}
      </main>
    </div>
  )
}
