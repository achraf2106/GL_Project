"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  MapPin,
  Clock,
  Star,
  Navigation,
  ChevronLeft,
  Check,
  Calendar,
  Loader2,
} from "lucide-react"
import ReviewSection from "@/components/review-section"
import ImageCarousel from "@/components/image-carousel"
import { notFound, useParams } from "next/navigation"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

interface Gym {
  id: number
  name: string
  address: string
  latitude: number
  longitude: number
  description?: string
  phone: string
  email?: string
  women_only?: boolean
  equipment?: string[]
  services?: string[]
  rating?: number
  reviews?: number
  image?: string
  images?: string[]
  openingHours?: string
  schedule?: Array<{
    day: string
    time: string
    name: string
    instructor: string
  }>
  plans?: Array<{
    name: string
    price: string
    period: string
    features: string[]
  }>
}

export default function GymDetailPage() {
  const params = useParams()
  const [gym, setGym] = useState<Gym | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isFavorite, setIsFavorite] = useState(false)

  const id = Array.isArray(params.id) ? params.id[0] : params.id

  useEffect(() => {
    if (id) {
      fetchGym(parseInt(id))
    }
  }, [id])

  const fetchGym = async (gymId: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/gyms/${gymId}`)
      if (response.ok) {
        const data = await response.json()
        setGym(data)
      } else {
        notFound()
      }
    } catch (error) {
      console.error('Error fetching gym:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    )
  }

  if (!gym) return notFound()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/explore">
            <button className="text-slate-400 hover:text-white transition-colors flex items-center gap-1">
              <ChevronLeft className="w-5 h-5" />
              <span className="font-semibold">Back to Explore</span>
            </button>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg overflow-hidden mb-6">
          {gym.images && gym.images.length > 0 ? (
            <ImageCarousel images={gym.images} alt={gym.name} />
          ) : gym.image ? (
            <img src={gym.image} alt={gym.name} className="w-full h-96 object-cover" />
          ) : (
            <div className="w-full h-96 bg-slate-700 flex items-center justify-center">
              <MapPin className="w-16 h-16 text-slate-500" />
            </div>
          )}
        </div>

        {/* Gym Info */}
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-8 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">{gym.name}</h1>
              <p className="text-slate-400 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                {gym.address}
              </p>
              {gym.women_only && (
                <span className="inline-block mt-2 bg-pink-500/20 text-pink-400 px-3 py-1 rounded text-sm">
                  Women Only Gym
                </span>
              )}
            </div>
            <button
              onClick={() => setIsFavorite(!isFavorite)}
              className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                isFavorite 
                  ? "bg-emerald-500 text-white" 
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
            >
              {isFavorite ? "❤️ Favorited" : "🤍 Add to Favorites"}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-slate-700/50 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-400 mb-2">
                <Star className="w-5 h-5 text-emerald-500" />
                <span className="text-sm">Rating</span>
              </div>
              <p className="text-white font-semibold">
                {gym.rating ? gym.rating.toFixed(1) : "N/A"} / 5.0
              </p>
            </div>
            <div className="bg-slate-700/50 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-400 mb-2">
                <Navigation className="w-5 h-5 text-emerald-500" />
                <span className="text-sm">Reviews</span>
              </div>
              <p className="text-white font-semibold">{gym.reviews || 0}</p>
            </div>
            <div className="bg-slate-700/50 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-400 mb-2">
                <Clock className="w-5 h-5 text-emerald-500" />
                <span className="text-sm">Hours</span>
              </div>
              <p className="text-white font-semibold">
                {gym.openingHours || "Contact for hours"}
              </p>
            </div>
          </div>

          {gym.description && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-white mb-2">About</h3>
              <p className="text-slate-300 leading-relaxed">{gym.description}</p>
            </div>
          )}

          {/* Contact */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-slate-400 text-sm mb-1">Phone</p>
              <a 
                href={`tel:${gym.phone}`} 
                className="text-emerald-500 hover:text-emerald-400"
              >
                {gym.phone}
              </a>
            </div>
            {gym.email && (
              <div>
                <p className="text-slate-400 text-sm mb-1">Email</p>
                <a 
                  href={`mailto:${gym.email}`} 
                  className="text-emerald-500 hover:text-emerald-400"
                >
                  {gym.email}
                </a>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => 
                window.open(
                  `https://www.google.com/maps/dir/?api=1&destination=${gym.latitude},${gym.longitude}`, 
                  '_blank'
                )
              }
              className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Navigation className="w-5 h-5" />
              Get Directions
            </button>
            <button className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-semibold transition-colors">
              View Website
            </button>
          </div>
        </div>

        {/* Weekly Schedule */}
        {gym.schedule && gym.schedule.length > 0 && (
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6 mb-6">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-500" />
              Weekly Schedule
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-slate-300">
                <thead className="text-slate-400 border-b border-slate-700">
                  <tr>
                    <th className="py-2 px-4">Day</th>
                    <th className="py-2 px-4">Time</th>
                    <th className="py-2 px-4">Class</th>
                    <th className="py-2 px-4">Instructor</th>
                  </tr>
                </thead>
                <tbody>
                  {gym.schedule.map((cls, index) => (
                    <tr 
                      key={index} 
                      className="border-b border-slate-700/50 hover:bg-slate-700/30"
                    >
                      <td className="py-3 px-4 text-emerald-400 font-medium">
                        {cls.day}
                      </td>
                      <td className="py-3 px-4">{cls.time}</td>
                      <td className="py-3 px-4 text-white">{cls.name}</td>
                      <td className="py-3 px-4 text-slate-400">{cls.instructor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Membership Plans */}
        {gym.plans && gym.plans.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-6">Membership Plans</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {gym.plans.map((plan) => (
                <div 
                  key={plan.name} 
                  className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6 hover:border-emerald-500 transition-colors"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                      <p className="text-slate-400 text-sm">{plan.period}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-emerald-500">
                        {plan.price}
                      </span>
                      <span className="text-slate-400 text-sm"> DZD</span>
                    </div>
                  </div>
                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature) => (
                      <li 
                        key={feature} 
                        className="flex items-center gap-2 text-slate-300"
                      >
                        <Check className="w-4 h-4 text-emerald-500" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <button className="w-full bg-slate-700 hover:bg-emerald-600 text-white py-3 rounded-lg font-semibold transition-colors">
                    Choose Plan
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Equipment & Services */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {gym.equipment && gym.equipment.length > 0 && (
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Equipment</h3>
              <div className="space-y-2">
                {gym.equipment.map((item) => (
                  <div key={item} className="flex items-center gap-2 text-slate-300">
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {gym.services && gym.services.length > 0 && (
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Services</h3>
              <div className="space-y-2">
                {gym.services.map((item) => (
                  <div key={item} className="flex items-center gap-2 text-slate-300">
                    <Check className="w-4 h-4 text-blue-500" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Reviews Section */}
        <ReviewSection gymId={gym.id} currentRating={gym.rating || 0} />
      </main>
    </div>
  )
}