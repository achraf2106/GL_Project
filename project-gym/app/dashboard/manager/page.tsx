"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { MapPin, Save, Loader2 } from "lucide-react"
import { GymDetailsForm } from "@/components/dashboard/manager/gym-details-form"
import { toast } from "sonner"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

interface Gym {
    id: number
    name: string
    address: string
    latitude: number
    longitude: number
    description?: string
    phone: string
    women_only?: boolean
}

export default function ManagerDashboard() {
    const [gym, setGym] = useState<Gym | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        fetchGym()
    }, [])

    const fetchGym = async () => {
        try {
            const token = localStorage.getItem('token') || localStorage.getItem('access_token')
            console.log("🔍 Manager Fetching Gyms...")
            console.log("🔍 Token:", token ? token.substring(0, 20) + '...' : 'NONE')

            const response = await fetch(`${API_BASE_URL}/gyms/manager/my-gyms`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })

            console.log("🔍 Response Status:", response.status)

            if (response.ok) {
                const gyms = await response.json()
                console.log("🔍 Gyms Found:", gyms)
                if (gyms.length > 0) {
                    setGym(gyms[0])
                } else {
                    console.log("⚠️ No gyms found for this manager.")
                }
            } else {
                const text = await response.text()
                console.error("🔴 Error Response:", text)
            }
        } catch (error) {
            console.error('Error fetching gym:', error)
            toast.error('Failed to load gym data')
        } finally {
            setIsLoading(false)
        }
    }

    const handleSave = async () => {
        if (!gym) return

        setIsSaving(true)
        try {
            const token = localStorage.getItem('access_token') || localStorage.getItem('token')
            const response = await fetch(`${API_BASE_URL}/gyms/${gym.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(gym)
            })

            if (response.ok) {
                toast.success('Changes saved successfully!')
            } else {
                toast.error('Failed to save changes')
            }
        } catch (error) {
            console.error('Error saving gym:', error)
            toast.error('Failed to save changes')
        } finally {
            setIsSaving(false)
        }
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            </div>
        )
    }

    if (!gym) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="text-center">
                    <p className="text-slate-400 mb-4">No gym found. Please create your gym first.</p>
                    <Link href="/dashboard/manager/gym/create">
                        <button className="bg-emerald-500 text-white px-6 py-2 rounded-lg hover:bg-emerald-600 transition-colors">
                            Create Gym
                        </button>
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-950 p-6">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                    <Link href="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                            <MapPin className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xl font-bold text-white">DZ-Fit Manager</span>
                    </Link>
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-white px-6 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                    >
                        {isSaving ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                            </>
                        ) : (
                            <>
                                <Save className="w-4 h-4" /> Save Changes
                            </>
                        )}
                    </button>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <GymDetailsForm gym={gym} setGym={setGym} />
                </div>
            </div>
        </div>
    )
}