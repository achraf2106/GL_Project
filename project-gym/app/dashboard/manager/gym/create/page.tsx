"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { MapPin, Building, Phone, Loader2, MapPinned, Save, AlertCircle } from "lucide-react"
import dynamic from "next/dynamic"

const ValidationMap = dynamic(() => import("@/components/validation-map"), {
    ssr: false,
    loading: () => <div className="h-64 bg-slate-800 rounded-lg animate-pulse" />,
})

const EQUIPMENT_LIST = [
    "Treadmills", "Ellipticals", "Stationary Bikes", "Rowing Machines",
    "Free Weights", "Dumbbells", "Barbells", "Weight Machines",
    "Cable Machines", "Smith Machine", "Squat Rack", "Bench Press",
    "Leg Press", "Pull-up Bar", "Dip Station", "Kettlebells",
    "Medicine Balls", "Resistance Bands", "Yoga Mats", "Boxing Bags",
    "Speed Bags", "Jump Ropes", "Battle Ropes", "TRX Suspension",
    "Foam Rollers", "Stretching Area", "Cardio Cinema", "Wi-Fi"
]

const SERVICES_LIST = [
    "Personal Training", "Group Classes", "Yoga Classes", "Pilates",
    "Zumba", "Spinning", "CrossFit", "Boxing Classes",
    "Kickboxing", "Martial Arts", "Swimming Pool", "Sauna",
    "Steam Room", "Massage Therapy", "Nutrition Consulting",
    "Locker Rooms", "Showers", "Towel Service", "Parking",
    "Childcare", "Juice Bar", "Supplement Store", "24/7 Access"
]

function isInAlgeria(lat: number, lng: number): boolean {
    return lat >= 18 && lat <= 37 && lng >= -9 && lng <= 12
}

export default function CreateGymPage() {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [isGeocoding, setIsGeocoding] = useState(false)
    const [geocodeError, setGeocodeError] = useState("")
    const [error, setError] = useState("")
    const [apiUrl, setApiUrl] = useState("")
    
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        address: "",
        phone: "",
        latitude: "",
        longitude: "",
        women_only: false,
        equipment: [] as string[],
        services: [] as string[],
    })

    useEffect(() => {
    // Check auth
    const token = localStorage.getItem('token')
    const userType = localStorage.getItem('user_type') // or however you store user type
    
    console.log('🔍 Auth check:', {
        hasToken: !!token,
        tokenPreview: token ? token.substring(0, 30) + '...' : 'none',
        userType: userType
    })
    
    if (!token) {
        console.log('🔴 No token found, redirecting to login')
        setError('You must be logged in as a gym manager')
        setTimeout(() => router.push('/login?type=manager'), 2000)
        return
    }

    // Set API URL
    const url = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
    setApiUrl(url)
    console.log('🟢 API URL:', url)
    console.log('🟢 Auth OK, ready to create gym')
}, [router])

    const handleGeocode = async () => {
        if (!formData.address) {
            setGeocodeError("Enter an address first")
            return
        }

        setIsGeocoding(true)
        setGeocodeError("")

        try {
            const url = `${apiUrl}/geocoding/geocode?address=${encodeURIComponent(formData.address)}&country=dz`
            console.log('🟡 Geocoding:', url)
            
            const response = await fetch(url)
            
            if (!response.ok) {
                throw new Error('Geocoding failed')
            }

            const result = await response.json()

            if (!result || !result.lat || !result.lng) {
                setGeocodeError("Address not found")
                return
            }

            if (!isInAlgeria(result.lat, result.lng)) {
                setGeocodeError("Address must be in Algeria")
                return
            }

            setFormData(prev => ({
                ...prev,
                latitude: result.lat.toFixed(6),
                longitude: result.lng.toFixed(6),
            }))
            
            console.log('🟢 Geocoded:', result)
        } catch (err) {
            console.error('🔴 Geocoding error:', err)
            setGeocodeError("Geocoding failed. Try again.")
        } finally {
            setIsGeocoding(false)
        }
    }

    const handleMapPositionChange = (lat: number, lng: number) => {
        setFormData(prev => ({
            ...prev,
            latitude: lat.toFixed(6),
            longitude: lng.toFixed(6),
        }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError("")
        setGeocodeError("")

        // Validate coordinates
        if (!formData.latitude || !formData.longitude) {
            setGeocodeError("Please geocode the address first")
            return
        }

        const lat = parseFloat(formData.latitude)
        const lng = parseFloat(formData.longitude)

        if (isNaN(lat) || isNaN(lng)) {
            setGeocodeError("Invalid coordinates")
            return
        }

        if (!isInAlgeria(lat, lng)) {
            setGeocodeError("Coordinates must be in Algeria")
            return
        }

        setIsLoading(true)

        try {
            const token = localStorage.getItem('token')
            
            if (!token) {
                throw new Error('Not authenticated. Please log in again.')
            }

            const payload = {
                name: formData.name,
                description: formData.description || "",
                address: formData.address,
                latitude: lat,
                longitude: lng,
                phone: formData.phone,
                women_only: formData.women_only,
                equipment: formData.equipment,
                services: formData.services
            }

            const url = `${apiUrl}/gyms/`
            
            console.log('🔵 Creating gym...')
            console.log('🔵 URL:', url)
            console.log('🔵 Payload:', payload)
            console.log('🔵 Token:', token.substring(0, 20) + '...')

            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload),
            })

            console.log('🔵 Response status:', response.status)

            if (!response.ok) {
                const errorText = await response.text()
                console.error('🔴 Error response:', errorText)
                
                let errorMessage = 'Failed to create gym'
                try {
                    const errorData = JSON.parse(errorText)
                    errorMessage = errorData.detail || errorMessage
                } catch (e) {
                    errorMessage = errorText || errorMessage
                }
                
                throw new Error(errorMessage)
            }

            const result = await response.json()
            console.log('🟢 Gym created:', result)

            // Redirect to manager dashboard (not edit page)
            router.push('/dashboard/manager')
            router.refresh() // Refresh to load the new gym

        } catch (err: any) {
            console.error('🔴 Submission error:', err)
            setError(err.message || 'Failed to create gym')
        } finally {
            setIsLoading(false)
        }
    }

    const toggleEquipment = (item: string) => {
        setFormData(prev => ({
            ...prev,
            equipment: prev.equipment.includes(item)
                ? prev.equipment.filter(e => e !== item)
                : [...prev.equipment, item]
        }))
    }

    const toggleService = (item: string) => {
        setFormData(prev => ({
            ...prev,
            services: prev.services.includes(item)
                ? prev.services.filter(s => s !== item)
                : [...prev.services, item]
        }))
    }

    return (
        <div className="min-h-screen bg-slate-950 flex flex-col">
            <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <Link href="/dashboard/manager" className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                            <MapPin className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xl font-bold text-white">DZ-Fit</span>
                    </Link>
                </div>
            </header>

            <main className="flex-1 flex items-center justify-center p-4 py-8">
                <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">
                    <div className="text-center mb-8">
                        <h1 className="text-3xl font-bold text-white mb-2">Create Your Gym</h1>
                        <p className="text-slate-400">Fill in your gym details below</p>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                            <p className="text-red-400 text-sm">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Basic Info */}
                        <div className="space-y-4">
                            <h2 className="text-lg font-semibold text-white border-b border-slate-800 pb-2">
                                Basic Information
                            </h2>
                            
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">
                                    Gym Name *
                                </label>
                                <div className="relative">
                                    <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                    <input
                                        type="text"
                                        required
                                        className="w-full bg-slate-800 border border-slate-700 text-white pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors"
                                        placeholder="PowerFit Gym"
                                        value={formData.name}
                                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">
                                    Description
                                </label>
                                <textarea
                                    className="w-full bg-slate-800 border border-slate-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors resize-none"
                                    placeholder="Describe your gym..."
                                    rows={4}
                                    value={formData.description}
                                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">
                                    Phone Number *
                                </label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                    <input
                                        type="tel"
                                        required
                                        className="w-full bg-slate-800 border border-slate-700 text-white pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors"
                                        placeholder="+213 555 123 456"
                                        value={formData.phone}
                                        onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id="women_only"
                                    checked={formData.women_only}
                                    onChange={(e) => setFormData(prev => ({ ...prev, women_only: e.target.checked }))}
                                    className="w-4 h-4 accent-emerald-500 cursor-pointer"
                                />
                                <label htmlFor="women_only" className="text-slate-300 cursor-pointer select-none">
                                    Women Only Gym
                                </label>
                            </div>
                        </div>

                        {/* Location */}
                        <div className="space-y-4">
                            <h2 className="text-lg font-semibold text-white border-b border-slate-800 pb-2">
                                Location
                            </h2>
                            
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">
                                    Address *
                                </label>
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                        <input
                                            type="text"
                                            required
                                            className="w-full bg-slate-800 border border-slate-700 text-white pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors"
                                            placeholder="Rue Didouche Mourad, Alger"
                                            value={formData.address}
                                            onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleGeocode}
                                        disabled={isGeocoding || !formData.address}
                                        className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 px-4 py-3 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
                                    >
                                        {isGeocoding ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Geocoding...
                                            </>
                                        ) : (
                                            <>
                                                <MapPinned className="w-4 h-4" />
                                                Geocode
                                            </>
                                        )}
                                    </button>
                                </div>
                                {geocodeError && (
                                    <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                                        <AlertCircle className="w-4 h-4" />
                                        {geocodeError}
                                    </p>
                                )}
                            </div>

                            {formData.latitude && formData.longitude && (
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-2">
                                        Validate Location (Drag to adjust)
                                    </label>
                                    <ValidationMap
                                        lat={parseFloat(formData.latitude)}
                                        lng={parseFloat(formData.longitude)}
                                        onPositionChange={handleMapPositionChange}
                                    />
                                    <p className="text-xs text-slate-500 mt-2">
                                        Coordinates: {formData.latitude}, {formData.longitude}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Equipment */}
                        <div className="space-y-4">
                            <h2 className="text-lg font-semibold text-white border-b border-slate-800 pb-2">
                                Equipment ({formData.equipment.length} selected)
                            </h2>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-64 overflow-y-auto p-4 bg-slate-800/50 rounded-lg custom-scrollbar">
                                {EQUIPMENT_LIST.map((item) => (
                                    <label 
                                        key={item} 
                                        className="flex items-center gap-2 text-slate-300 hover:bg-slate-700/50 p-2 rounded cursor-pointer transition-colors"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={formData.equipment.includes(item)}
                                            onChange={() => toggleEquipment(item)}
                                            className="w-4 h-4 accent-emerald-500 cursor-pointer"
                                        />
                                        <span className="text-sm select-none">{item}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Services */}
                        <div className="space-y-4">
                            <h2 className="text-lg font-semibold text-white border-b border-slate-800 pb-2">
                                Services ({formData.services.length} selected)
                            </h2>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-64 overflow-y-auto p-4 bg-slate-800/50 rounded-lg custom-scrollbar">
                                {SERVICES_LIST.map((item) => (
                                    <label 
                                        key={item} 
                                        className="flex items-center gap-2 text-slate-300 hover:bg-slate-700/50 p-2 rounded cursor-pointer transition-colors"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={formData.services.includes(item)}
                                            onChange={() => toggleService(item)}
                                            className="w-4 h-4 accent-emerald-500 cursor-pointer"
                                        />
                                        <span className="text-sm select-none">{item}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-4 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Creating Gym...
                                </>
                            ) : (
                                <>
                                    <Save className="w-5 h-5" />
                                    Create Gym
                                </>
                            )}
                        </button>
                    </form>
                </div>
            </main>

            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: rgb(30 41 59);
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgb(71 85 105);
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgb(100 116 139);
                }
            `}</style>
        </div>
    )
}