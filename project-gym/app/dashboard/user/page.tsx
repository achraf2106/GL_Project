"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { MapPin, Filter, MapIcon, MapPinIcon, LogOut } from "lucide-react"
import GymCard from "@/components/gym-card"
import GymMap from "@/components/gym-map"
import { Gym } from "@/lib/types"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function UserDashboard() {
  const [gyms, setGyms] = useState<Gym[]>([])
  const [showMap, setShowMap] = useState(false)
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([])
  const [searchDistance, setSearchDistance] = useState(5)
  const [loading, setLoading] = useState(true)

  const equipment = ["Weights", "Cardio", "Yoga", "Pool", "CrossFit", "Boxing", "Pilates", "Spa"]

  // Fetch from backend
  useEffect(() => {
    const fetchGyms = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/gyms/search?lat=36.7538&lng=3.0588&radius=50`)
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
  }, [])

  const filteredGyms = gyms.filter((gym) => {
    const hasRequiredEquipment =
      selectedEquipment.length === 0 ||
      selectedEquipment.some((eq) => gym.equipment?.some((e) => e.name === eq))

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

          <button className="text-slate-400 hover:text-white transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-white mb-6">Find Your Perfect Gym</h1>

        {!showMap ? (
          <>
            <div className="mb-4 text-slate-400">
              {loading
                ? "Loading gyms..."
                : `Found ${filteredGyms.length} gym${filteredGyms.length !== 1 ? "s" : ""}`}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGyms.map((gym) => (
                <GymCard key={gym.id} gym={gym} />
              ))}
            </div>
          </>
        ) : (
          <div
            className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg overflow-hidden"
            style={{ height: "500px" }}
          >
            <GymMap gyms={filteredGyms} userLocation={null} />
          </div>
        )}
      </main>
    </div>
  )
}
