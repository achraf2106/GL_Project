"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
    MapPin,
    Save,
    Loader2,
    Image as ImageIcon,
    Settings,
    BarChart3,
    Edit
} from "lucide-react"
import { GymDetailsForm } from "@/components/dashboard/manager/gym-details-form"
import ImageUpload from "@/components/image-upload"
import { toast } from "sonner"

const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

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
    images?: string[]
}

type Tab = "overview" | "images" | "equipment" | "settings"

export default function ManagerDashboard() {
    const [gym, setGym] = useState<Gym | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [activeTab, setActiveTab] = useState<Tab>("overview")

    useEffect(() => {
        fetchGym()
    }, [])

    const fetchGym = async () => {
        try {
            const token =
                localStorage.getItem("token") ||
                localStorage.getItem("access_token")

            if (!token) {
                toast.error("Please log in again")
                return
            }

            const response = await fetch(
                `${API_BASE_URL}/gyms/manager/my-gyms`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            )

            if (!response.ok) {
                const errorText = await response.text()
                console.error("Error fetching gym:", errorText)
                toast.error("Failed to load gym data")
                return
            }

            const gyms = await response.json()

            if (Array.isArray(gyms) && gyms.length > 0) {
                const gymData = gyms[0]

                setGym({
                    ...gymData,
                    equipment: gymData.equipment || [],
                    services: gymData.services || [],
                    images: gymData.images || []
                })
            } else {
                console.log("No gyms found for this manager.")
            }
        } catch (error) {
            console.error("Error fetching gym:", error)
            toast.error("Failed to load gym data")
        } finally {
            setIsLoading(false)
        }
    }

    const handleSave = async () => {
        if (!gym) return

        setIsSaving(true)

        try {
            const token =
                localStorage.getItem("token") ||
                localStorage.getItem("access_token")

            if (!token) {
                toast.error("Please log in again")
                return
            }

            const response = await fetch(
                `${API_BASE_URL}/gyms/${gym.id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(gym)
                }
            )

            if (response.ok) {
                toast.success("Changes saved successfully!")
            } else {
                const errorText = await response.text()
                console.error("Error saving gym:", errorText)
                toast.error("Failed to save changes")
            }
        } catch (error) {
            console.error("Error saving gym:", error)
            toast.error("Failed to save changes")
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
                    <p className="text-slate-400 mb-4">
                        No gym found. Please create your gym first.
                    </p>

                    <Link
                        href="/dashboard/manager/gym/create"
                        className="inline-block bg-emerald-500 text-white px-6 py-2 rounded-lg hover:bg-emerald-600 transition-colors"
                    >
                        Create Gym
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-950 p-6">
            <div className="max-w-6xl mx-auto">

                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <Link
                            href="/"
                            className="flex items-center gap-2 mb-2"
                        >
                            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                                <MapPin className="w-5 h-5 text-white" />
                            </div>

                            <span className="text-xl font-bold text-white">
                                DZ-Fit Manager
                            </span>
                        </Link>

                        <h2 className="text-2xl font-bold text-white ml-10">
                            {gym.name}
                        </h2>
                    </div>

                    <Link
                        href="/dashboard/manager/gym/edit"
                        className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                    >
                        <Edit className="w-4 h-4" />
                        Edit Gym
                    </Link>
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-800">

                    <button
                        onClick={() => setActiveTab("overview")}
                        className={`px-4 py-2 font-medium transition-colors ${
                            activeTab === "overview"
                                ? "text-emerald-400 border-b-2 border-emerald-400"
                                : "text-slate-400 hover:text-white"
                        }`}
                    >
                        <BarChart3 className="w-4 h-4 inline mr-2" />
                        Overview
                    </button>

                    <button
                        onClick={() => setActiveTab("images")}
                        className={`px-4 py-2 font-medium transition-colors ${
                            activeTab === "images"
                                ? "text-emerald-400 border-b-2 border-emerald-400"
                                : "text-slate-400 hover:text-white"
                        }`}
                    >
                        <ImageIcon className="w-4 h-4 inline mr-2" />
                        Images
                    </button>

                    <button
                        onClick={() => setActiveTab("equipment")}
                        className={`px-4 py-2 font-medium transition-colors ${
                            activeTab === "equipment"
                                ? "text-emerald-400 border-b-2 border-emerald-400"
                                : "text-slate-400 hover:text-white"
                        }`}
                    >
                        Equipment & Services
                    </button>

                    <button
                        onClick={() => setActiveTab("settings")}
                        className={`px-4 py-2 font-medium transition-colors ${
                            activeTab === "settings"
                                ? "text-emerald-400 border-b-2 border-emerald-400"
                                : "text-slate-400 hover:text-white"
                        }`}
                    >
                        <Settings className="w-4 h-4 inline mr-2" />
                        Settings
                    </button>
                </div>

                {/* Tab Content */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

                    {/* Overview */}
                    {activeTab === "overview" && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-xl font-bold text-white mb-4">
                                    Gym Overview
                                </h3>

                                <div className="grid md:grid-cols-2 gap-4">

                                    <div className="bg-slate-800/50 rounded-lg p-4">
                                        <p className="text-slate-400 text-sm mb-1">
                                            Address
                                        </p>
                                        <p className="text-white">
                                            {gym.address}
                                        </p>
                                    </div>

                                    <div className="bg-slate-800/50 rounded-lg p-4">
                                        <p className="text-slate-400 text-sm mb-1">
                                            Phone
                                        </p>
                                        <p className="text-white">
                                            {gym.phone}
                                        </p>
                                    </div>

                                    <div className="bg-slate-800/50 rounded-lg p-4">
                                        <p className="text-slate-400 text-sm mb-1">
                                            Equipment Count
                                        </p>
                                        <p className="text-white text-2xl font-bold">
                                            {gym.equipment?.length || 0}
                                        </p>
                                    </div>

                                    <div className="bg-slate-800/50 rounded-lg p-4">
                                        <p className="text-slate-400 text-sm mb-1">
                                            Services Count
                                        </p>
                                        <p className="text-white text-2xl font-bold">
                                            {gym.services?.length || 0}
                                        </p>
                                    </div>
                                </div>

                                {gym.description && (
                                    <div className="mt-4 bg-slate-800/50 rounded-lg p-4">
                                        <p className="text-slate-400 text-sm mb-2">
                                            Description
                                        </p>
                                        <p className="text-white">
                                            {gym.description}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Images */}
                    {activeTab === "images" && (
                        <div>
                            <h3 className="text-xl font-bold text-white mb-4">
                                Gym Images
                            </h3>

                            <ImageUpload
                                images={gym.images || []}
                                onChange={(newImages) =>
                                    setGym({
                                        ...gym,
                                        images: newImages
                                    })
                                }
                                gymId={gym.id}
                            />
                        </div>
                    )}

                    {/* Equipment & Services */}
                    {activeTab === "equipment" && (
                        <div>
                            <h3 className="text-xl font-bold text-white mb-4">
                                Equipment & Services
                            </h3>

                            <div className="grid md:grid-cols-2 gap-6">

                                <div>
                                    <h4 className="text-lg font-semibold text-white mb-3">
                                        Equipment
                                    </h4>

                                    <div className="bg-slate-800/50 rounded-lg p-4">
                                        {gym.equipment && gym.equipment.length > 0 ? (
                                            <div className="flex flex-wrap gap-2">
                                                {gym.equipment.map((eq, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-lg text-sm"
                                                    >
                                                        {eq}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-slate-400">
                                                No equipment added yet
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <h4 className="text-lg font-semibold text-white mb-3">
                                        Services
                                    </h4>

                                    <div className="bg-slate-800/50 rounded-lg p-4">
                                        {gym.services && gym.services.length > 0 ? (
                                            <div className="flex flex-wrap gap-2">
                                                {gym.services.map((svc, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="bg-blue-500/20 text-blue-300 px-3 py-1 rounded-lg text-sm"
                                                    >
                                                        {svc}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-slate-400">
                                                No services added yet
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4">
                                <Link
                                    href="/dashboard/manager/gym/edit"
                                    className="inline-block bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                                >
                                    Edit Equipment & Services
                                </Link>
                            </div>
                        </div>
                    )}

                    {/* Settings */}
                    {activeTab === "settings" && (
                        <div>
                            <h3 className="text-xl font-bold text-white mb-4">
                                Gym Settings
                            </h3>

                            <GymDetailsForm
                                gym={gym}
                                setGym={setGym}
                            />

                            <div className="mt-6 flex justify-end">
                                <button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-white px-6 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                                >
                                    {isSaving ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4" />
                                            Save Changes
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    )
}