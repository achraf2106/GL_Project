"use client"

import { useState, useEffect } from "react" 
import Link from "next/link"
import { MapPin, Heart, Trash2, LogOut, ChevronLeft, Star } from "lucide-react"
import { Gym } from "@/lib/types"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';  

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<Gym[]>([])

  
  useEffect(() => {
    const fetchFavorites = async () => {
      const token = localStorage.getItem('authToken')
      if (!token) return
      
      try {
        const response = await fetch(`${API_BASE_URL}/favorites`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        const data = await response.json()
        setFavorites(data)
      } catch (error) {
        console.error('Error fetching favorites:', error)
      }
    }
    fetchFavorites()
  }, [])

  const handleRemove = async (id: number) => {
    const token = localStorage.getItem('authToken')
    try {
      await fetch(`${API_BASE_URL}/favorites/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      setFavorites(favorites.filter((gym) => gym.id !== id))
    } catch (error) {
      console.error('Error removing favorite:', error)
      alert('Failed to remove favorite')
    }
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/profile">
            <button className="text-slate-400 hover:text-white transition-colors flex items-center gap-2">
              <ChevronLeft className="w-5 h-5" />
              <span>Back</span>
            </button>
          </Link>

          <div className="flex items-center gap-2">
            <Heart className="w-6 h-6 text-emerald-500" />
            <span className="text-lg font-bold text-white">My Favorites</span>
          </div>

          <button className="text-slate-400 hover:text-white transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {favorites.length === 0 ? (
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-12 text-center">
            <Heart className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">No Favorites Yet</h2>
            <p className="text-slate-400 mb-6">
              Start exploring gyms and add them to your favorites to keep track of your preferred fitness centers.
            </p>
            <Link href="/dashboard/user">
              <button className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-lg font-semibold transition-colors inline-block">
                Browse Gyms
              </button>
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-3xl font-bold text-white">My Favorite Gyms ({favorites.length})</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {favorites.map((gym) => (
                <div
                  key={gym.id}
                  className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg overflow-hidden hover:border-emerald-500 transition-colors group relative"
                >
                  {/* Remove Button */}
                  <button
                    onClick={() => handleRemove(gym.id)}
                    className="absolute top-3 right-3 bg-red-500/80 hover:bg-red-600 text-white p-2 rounded-lg z-10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  {/* Image */}
                  <Link href={`/gyms/${gym.id}`}>
                    <div
                      className="h-40 bg-cover bg-center group-hover:scale-105 transition-transform cursor-pointer"
                      style={{
                        backgroundImage: gym.photos?.length ? `url('${gym.photos[0].url}')` : 'url(/placeholder.svg)',
                      }}
                    />
                  </Link>

                  {/* Content */}
                  <div className="p-4">
                    <Link href={`/gyms/${gym.id}`}>
                      <div className="flex items-start justify-between mb-2 cursor-pointer group">
                        <h3 className="text-lg font-semibold text-white group-hover:text-emerald-400 transition-colors flex-1">
                          {gym.name}
                        </h3>
                        <div className="flex items-center gap-1 bg-emerald-500/20 px-2 py-1 rounded">
                          <Star className="w-4 h-4 text-emerald-500" />
                          <span className="text-emerald-400 text-sm font-semibold">{gym.rating || 0}</span>
                        </div>
                      </div>
                    </Link>

                    <p className="text-slate-400 text-sm mb-3 flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {gym.address}
                    </p>

                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-slate-400 text-sm">Distance</span>
                        <span className="text-emerald-400 font-semibold">{gym.distance?.toFixed(1) || 0} km</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 text-sm">Reviews</span>
                        <span className="text-slate-300 text-sm">{gym.reviews?.length || 0}</span>
                      </div>
                    </div>

                    {/* Equipment Tags */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      {gym.equipment?.slice(0, 2).map((eq) => (
                        <span key={eq.id} className="bg-slate-700/50 text-slate-300 text-xs px-2 py-1 rounded">
                          {eq.name}
                        </span>
                      ))}
                      {gym.equipment && gym.equipment.length > 2 && (
                        <span className="bg-slate-700/50 text-slate-300 text-xs px-2 py-1 rounded">
                          +{gym.equipment.length - 2}
                        </span>
                      )}
                    </div>

                    <Link href={`/gyms/${gym.id}`}>
                      <button className="w-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 py-2 rounded-lg font-semibold transition-colors">
                        View Details
                      </button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
