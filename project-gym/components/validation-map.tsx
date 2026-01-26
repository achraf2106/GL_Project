"use client"

import { useState } from "react"
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

interface ValidationMapProps {
    lat: number
    lng: number
    onPositionChange: (lat: number, lng: number) => void
}

// Fix for default marker icon in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

function DraggableMarker({ position, onPositionChange }: { position: [number, number]; onPositionChange: (lat: number, lng: number) => void }) {
    const [markerPosition, setMarkerPosition] = useState(position)

    const eventHandlers = {
        dragend(e: any) {
            const marker = e.target
            const position = marker.getLatLng()
            setMarkerPosition([position.lat, position.lng])
            onPositionChange(position.lat, position.lng)
        },
    }

    return <Marker position={markerPosition} draggable={true} eventHandlers={eventHandlers} />
}

function MapClickHandler({ onPositionChange }: { onPositionChange: (lat: number, lng: number) => void }) {
    useMapEvents({
        click(e) {
            onPositionChange(e.latlng.lat, e.latlng.lng)
        },
    })
    return null
}

export default function ValidationMap({ lat, lng, onPositionChange }: ValidationMapProps) {
    const position: [number, number] = [lat, lng]

    return (
        <div className="h-64 w-full rounded-lg overflow-hidden border border-slate-700 relative z-0">
            <MapContainer center={position} zoom={15} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <DraggableMarker position={position} onPositionChange={onPositionChange} />
                <MapClickHandler onPositionChange={onPositionChange} />
            </MapContainer>
            <div className="absolute bottom-2 left-2 bg-slate-900/90 text-white text-xs px-2 py-1 rounded z-[1000]">
                Glissez le marqueur ou cliquez pour ajuster
            </div>
        </div>
    )
}
