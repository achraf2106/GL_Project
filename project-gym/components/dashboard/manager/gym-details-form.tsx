import { MapPin, Search, Loader2, Clock } from "lucide-react"
import dynamic from "next/dynamic"
import ImageUpload from "@/components/image-upload"
import { EQUIPMENT_LIST, SERVICES_LIST } from "@/lib/gym-constants"
import { geocodeAddress } from "@/lib/geocoding"
import { useState } from "react"

const ValidationMap = dynamic(() => import("@/components/validation-map"), {
    ssr: false,
    loading: () => <div className="h-64 w-full bg-slate-800 animate-pulse rounded-lg" />,
})

// USE REAL GYM TYPE FROM API
interface Gym {
    id: number
    name: string
    address: string
    latitude: number
    longitude: number
    description?: string
    phone: string
    women_only?: boolean
    equipment?: string[]
    services?: string[]
}

interface GymDetailsFormProps {
    gym: Gym
    setGym: (gym: Gym) => void
}

export function GymDetailsForm({ gym, setGym }: GymDetailsFormProps) {
    const [isGeocoding, setIsGeocoding] = useState(false)

    const handleGeocode = async () => {
        if (!gym.address) return
        setIsGeocoding(true)
        const result = await geocodeAddress(gym.address)
        if (result) {
            setGym({ ...gym, latitude: result.lat, longitude: result.lng })
        }
        setIsGeocoding(false)
    }

    return (
        <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Gym Name</label>
                    <input
                        type="text"
                        value={gym.name}
                        onChange={(e) => setGym({ ...gym, name: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-emerald-500"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Phone</label>
                    <input
                        type="tel"
                        value={gym.phone}
                        onChange={(e) => setGym({ ...gym, phone: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-emerald-500"
                    />
                </div>
                
                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-400 mb-1">Address</label>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input
                                type="text"
                                value={gym.address}
                                onChange={(e) => setGym({ ...gym, address: e.target.value })}
                                className="w-full bg-slate-800 border border-slate-700 text-white pl-9 pr-4 py-2 rounded-lg focus:outline-none focus:border-emerald-500"
                            />
                        </div>
                        <button
                            onClick={handleGeocode}
                            disabled={isGeocoding || !gym.address}
                            className="bg-slate-800 border border-slate-700 text-white px-3 rounded-lg hover:bg-slate-700 disabled:opacity-50"
                            title="Search coordinates"
                        >
                            {isGeocoding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                        </button>
                    </div>
                </div>

                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-400 mb-2">Location</label>
                    <ValidationMap
                        lat={gym.latitude}
                        lng={gym.longitude}
                        onPositionChange={(lat, lng) => setGym({ ...gym, latitude: lat, longitude: lng })}
                    />
                    <div className="grid grid-cols-2 gap-4 mt-2">
                        <div>
                            <label className="text-xs text-slate-500">Latitude</label>
                            <input
                                type="number"
                                value={gym.latitude}
                                readOnly
                                className="w-full bg-slate-800/50 border border-slate-700 text-slate-400 px-3 py-1 rounded text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-slate-500">Longitude</label>
                            <input
                                type="number"
                                value={gym.longitude}
                                readOnly
                                className="w-full bg-slate-800/50 border border-slate-700 text-slate-400 px-3 py-1 rounded text-sm"
                            />
                        </div>
                    </div>
                </div>
                
                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-400 mb-1">Description</label>
                    <textarea
                        value={gym.description || ''}
                        onChange={(e) => setGym({ ...gym, description: e.target.value })}
                        rows={4}
                        className="w-full bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-emerald-500"
                    />
                </div>

                <div className="md:col-span-2">
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={gym.women_only || false}
                            onChange={(e) => setGym({ ...gym, women_only: e.target.checked })}
                            className="w-4 h-4 accent-emerald-500"
                        />
                        <span className="text-slate-300">Women Only Gym</span>
                    </label>
                </div>
            </div>

            <div>
                <h3 className="text-lg font-semibold text-white mb-3">Equipment & Services</h3>
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-3">Equipment</label>
                        <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto p-2 bg-slate-800/50 rounded-lg">
                            {EQUIPMENT_LIST.map((item) => (
                                <label key={item} className="flex items-center gap-2 text-slate-300 hover:bg-slate-700/50 p-2 rounded cursor-pointer transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={(gym.equipment || []).includes(item)}
                                        onChange={(e) => {
                                            const current = gym.equipment || []
                                            if (e.target.checked) {
                                                setGym({ ...gym, equipment: [...current, item] })
                                            } else {
                                                setGym({ ...gym, equipment: current.filter(eq => eq !== item) })
                                            }
                                        }}
                                        className="w-4 h-4 accent-emerald-500"
                                    />
                                    <span className="text-sm">{item}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-3">Services</label>
                        <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto p-2 bg-slate-800/50 rounded-lg">
                            {SERVICES_LIST.map((item) => (
                                <label key={item} className="flex items-center gap-2 text-slate-300 hover:bg-slate-700/50 p-2 rounded cursor-pointer transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={(gym.services || []).includes(item)}
                                        onChange={(e) => {
                                            const current = gym.services || []
                                            if (e.target.checked) {
                                                setGym({ ...gym, services: [...current, item] })
                                            } else {
                                                setGym({ ...gym, services: current.filter(svc => svc !== item) })
                                            }
                                        }}
                                        className="w-4 h-4 accent-emerald-500"
                                    />
                                    <span className="text-sm">{item}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}