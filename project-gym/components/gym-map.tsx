"use client"

import { useEffect, useState } from "react"
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet"
import "leaflet/dist/leaflet.css"
import "leaflet-defaulticon-compatibility"
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css"
import { Gym } from "@/lib/types"
import Link from "next/link"
import { Navigation } from "lucide-react"

interface GymMapProps {
  gyms: Gym[]
  userLocation: { lat: number; lng: number } | null
}

function MapUpdater({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap()
  useEffect(() => {
    map.setView([center.lat, center.lng], map.getZoom())
  }, [center, map])
  return null
}

export default function GymMap({ gyms, userLocation }: GymMapProps) {
  const [mounted, setMounted] = useState(false)
  const defaultCenter = { lat: 36.7538, lng: 3.0588 } // Algiers center

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return <div className="w-full h-full bg-slate-900 animate-pulse" />

  return (
    <MapContainer
      center={[defaultCenter.lat, defaultCenter.lng]}
      zoom={13}
      style={{ width: "100%", height: "100%" }}
      className="z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {userLocation && (
        <>
          <Marker position={[userLocation.lat, userLocation.lng]}>
            <Popup>You are here</Popup>
          </Marker>
          <MapUpdater center={userLocation} />
        </>
      )}

      {gyms.map((gym) => (
        <Marker key={gym.id} position={[gym.latitude, gym.longitude]}>
          <Popup>
            <div className="min-w-50">
              <h3 className="font-bold text-slate-900 mb-1">{gym.name}</h3>
              <p className="text-slate-600 text-sm mb-2">{gym.address}</p>
              <div className="flex justify-between items-center">
                <span className="text-emerald-600 font-semibold">{gym.distance?.toFixed(1)} km</span>
                <Link
                  href={`/gyms/${gym.id}`}
                  className="bg-emerald-500 text-white px-3 py-1 rounded text-sm hover:bg-emerald-600 transition-colors flex items-center gap-1"
                >
                  View <Navigation className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
