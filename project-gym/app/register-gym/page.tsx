"use client"

import { useState, useEffect } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { MapPin, Building, User, Mail, Lock, Phone, ArrowRight, Loader2, MapPinned } from "lucide-react"
import { useRouter } from "next/navigation"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// Dynamic import to avoid SSR issues
const ValidationMap = dynamic(() => import("@/components/validation-map"), {
    ssr: false,
    loading: () => <div className="h-64 bg-slate-800 rounded-lg animate-pulse" />,
})

// Helper function to check if coordinates are in Algeria
function isInAlgeria(lat: number, lng: number): boolean {
    // Algeria bounds: approximately 18°N to 37°N, 9°W to 12°E
    return lat >= 18 && lat <= 37 && lng >= -9 && lng <= 12
}

export default function RegisterGymPage() {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [isGeocoding, setIsGeocoding] = useState(false)
    const [geocodeError, setGeocodeError] = useState("")
    const [showMap, setShowMap] = useState(false)
    const [error, setError] = useState("")
    const [formData, setFormData] = useState({
        managerName: "",
        email: "",
        password: "",
        gymName: "",
        gymDescription: "",
        address: "",
        phone: "",
        lat: "",
        lng: "",
    })

    // Show map when coordinates are available
    useEffect(() => {
        if (formData.lat && formData.lng) {
            setShowMap(true)
        }
    }, [formData.lat, formData.lng])

    const handleGeocode = async () => {
        if (!formData.address) {
            setGeocodeError("Veuillez saisir une adresse d'abord")
            return
        }

        setIsGeocoding(true)
        setGeocodeError("")

        try {
            const params = new URLSearchParams({
                address: formData.address,
                country: 'dz'
            })

            const response = await fetch(`${API_BASE_URL}/geocoding/geocode?${params}`)

            if (!response.ok) {
                throw new Error('Geocoding failed')
            }

            const result = await response.json()

            if (!result) {
                setGeocodeError("Adresse introuvable. Veuillez vérifier et réessayer.")
                return
            }

            if (!isInAlgeria(result.lat, result.lng)) {
                setGeocodeError("L'adresse doit être en Algérie")
                return
            }

            setFormData({
                ...formData,
                lat: result.lat.toFixed(6),
                lng: result.lng.toFixed(6),
            })
        } catch (error) {
            console.error('Geocoding error:', error)
            setGeocodeError("Erreur lors du géocodage. Veuillez réessayer.")
        } finally {
            setIsGeocoding(false)
        }
    }

    const handleMapPositionChange = (lat: number, lng: number) => {
        setFormData({
            ...formData,
            lat: lat.toFixed(6),
            lng: lng.toFixed(6),
        })
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError("")

        setIsLoading(true)

        try {
            // Register the manager account
            console.log('Registering manager...')
            const registerResponse = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: formData.managerName,
                    email: formData.email,
                    password: formData.password,
                    user_type: 'manager'
                }),
            })

            if (!registerResponse.ok) {
                const errorData = await registerResponse.json()
                throw new Error(errorData.detail || 'Registration failed')
            }

            const registerData = await registerResponse.json()
            console.log('✅ Registration successful:', registerData)

            // Show success message and explain next steps
            alert(`Registration successful! Please check your email (${formData.email}) for a verification code. After verifying, you can log in and create your gym.`)
            
            // Redirect to login where they can verify their email
            router.push('/login')

        } catch (err: any) {
            setError(err.message || 'Une erreur s\'est produite lors de l\'inscription')
            console.error('Registration error:', err)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-slate-950 flex flex-col">
            {/* Header */}
            <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                            <MapPin className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xl font-bold text-white">DZ-Fit</span>
                    </Link>
                    <Link href="/login" className="text-slate-400 hover:text-white transition-colors">
                        Already have an account? Login
                    </Link>
                </div>
            </header>

            <main className="flex-1 flex items-center justify-center p-4 py-8">
                <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">
                    <div className="text-center mb-8">
                        <h1 className="text-3xl font-bold text-white mb-2">Register Your Gym</h1>
                        <p className="text-slate-400">Join DZ-Fit and reach thousands of fitness enthusiasts.</p>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                            <p className="text-red-400 text-sm">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Manager Details */}
                        <div className="space-y-4">
                            <h2 className="text-lg font-semibold text-white border-b border-slate-800 pb-2">Manager Details</h2>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Full Name</label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                        <input
                                            type="text"
                                            required
                                            className="w-full bg-slate-800 border border-slate-700 text-white pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors"
                                            placeholder="John Doe"
                                            value={formData.managerName}
                                            onChange={(e) => setFormData({ ...formData, managerName: e.target.value })}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Email Address</label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                        <input
                                            type="email"
                                            required
                                            className="w-full bg-slate-800 border border-slate-700 text-white pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors"
                                            placeholder="john@example.com"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        />
                                    </div>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                        <input
                                            type="password"
                                            required
                                            minLength={8}
                                            className="w-full bg-slate-800 border border-slate-700 text-white pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors"
                                            placeholder="••••••••"
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Gym Details - Added Later */}
                        <div className="space-y-4 bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                            <h2 className="text-lg font-semibold text-white">Gym Details - Add Later</h2>
                            <p className="text-sm text-slate-400">
                                After you verify your email and log in, you'll be able to add your gym details (name, address, equipment, services, etc.) from your manager dashboard.
                            </p>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-4 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Creating Account...
                                </>
                            ) : (
                                <>
                                    Register as Gym Manager <ArrowRight className="w-5 h-5" />
                                </>
                            )}
                        </button>

                        <p className="text-sm text-slate-400 text-center">
                            You'll receive a verification email. After verifying your account, log in to create and manage your gym.
                        </p>
                    </form>
                </div>
            </main>
        </div>
    )
}