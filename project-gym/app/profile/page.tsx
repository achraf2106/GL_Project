"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { MapPin, Mail, Phone, User, LogOut, Heart, Calendar, Edit2, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

interface UserProfile {
    id: number
    username: string
    email: string
    phone?: string
    bio?: string
    user_type: string
    created_at: string
}

export default function ProfilePage() {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(true)
    const [isEditing, setIsEditing] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [profile, setProfile] = useState<UserProfile | null>(null)
    const [formData, setFormData] = useState({
        username: "",
        phone: "",
        bio: ""
    })

    useEffect(() => {
        fetchUserProfile()
    }, [])

    const fetchUserProfile = async () => {
        const token = localStorage.getItem('token')
        if (!token) {
            router.push('/login')
            return
        }

        try {
            const response = await fetch(`${API_BASE_URL}/auth/me`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })

            if (!response.ok) {
                throw new Error('Failed to fetch profile')
            }

            const userData = await response.json()
            setProfile(userData)
            setFormData({
                username: userData.username,
                phone: userData.phone || "",
                bio: userData.bio || ""
            })
        } catch (error) {
            console.error('Error fetching profile:', error)
            alert('Failed to load profile')
        } finally {
            setIsLoading(false)
        }
    }

    const handleSave = async () => {
        const token = localStorage.getItem('token')
        setIsSaving(true)

        try {
            const response = await fetch(`${API_BASE_URL}/auth/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            })

            if (!response.ok) {
                throw new Error('Failed to update profile')
            }

            const updatedProfile = await response.json()
            setProfile(updatedProfile)
            setIsEditing(false)
            alert('Profile updated successfully!')
        } catch (error) {
            console.error('Error updating profile:', error)
            alert('Failed to update profile')
        } finally {
            setIsSaving(false)
        }
    }

    const handleLogout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('isAuthenticated')
        router.push('/login')
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            </div>
        )
    }

    if (!profile) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="text-center">
                    <p className="text-slate-400">Failed to load profile</p>
                    <button
                        onClick={() => router.push('/login')}
                        className="mt-4 bg-emerald-500 text-white px-6 py-2 rounded-lg"
                    >
                        Back to Login
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
            {/* Header */}
            <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-10">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
                    <Link href={profile.user_type === 'manager' ? '/dashboard/manager' : '/explore'}>
                        <div className="flex items-center gap-2 cursor-pointer">
                            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                                <MapPin className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-lg font-bold text-white">DZ-Fit</span>
                        </div>
                    </Link>

                    <button
                        onClick={handleLogout}
                        className="text-slate-400 hover:text-red-400 transition-colors flex items-center gap-1"
                    >
                        <LogOut className="w-5 h-5" />
                        <span className="text-sm">Logout</span>
                    </button>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 py-8">
                {/* Profile Header */}
                <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-8 mb-8">
                    <div className="flex items-start justify-between mb-6">
                        <div className="flex items-start gap-6">
                            <div className="w-24 h-24 bg-gradient-to-br from-emerald-500 to-blue-500 rounded-lg flex items-center justify-center">
                                <User className="w-12 h-12 text-white" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold text-white mb-2">{profile.username}</h1>
                                <p className="text-slate-400 mb-3 flex items-center gap-2">
                                    <Calendar className="w-4 h-4" />
                                    Member since {new Date(profile.created_at).toLocaleDateString()}
                                </p>
                                <span className="inline-block bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded text-sm">
                                    {profile.user_type === 'manager' ? 'Gym Manager' : 'Member'}
                                </span>
                                {profile.bio && (
                                    <p className="text-slate-300 max-w-md mt-3">{profile.bio}</p>
                                )}
                            </div>
                        </div>

                        <button
                            onClick={() => {
                                if (isEditing) {
                                    handleSave()
                                } else {
                                    setIsEditing(true)
                                }
                            }}
                            disabled={isSaving}
                            className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-white px-6 py-2 rounded-lg font-semibold flex items-center gap-2 transition-colors"
                        >
                            {isSaving ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Edit2 className="w-4 h-4" />
                                    {isEditing ? "Save" : "Edit Profile"}
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Edit Form */}
                {isEditing && (
                    <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-8 mb-8">
                        <h2 className="text-2xl font-bold text-white mb-6">Edit Profile</h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-slate-300 font-medium mb-2">Username</label>
                                <input
                                    type="text"
                                    value={formData.username}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div>
                                <label className="block text-slate-300 font-medium mb-2">Phone</label>
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                                    placeholder="+213 555 123 456"
                                />
                            </div>

                            <div>
                                <label className="block text-slate-300 font-medium mb-2">Bio</label>
                                <textarea
                                    value={formData.bio}
                                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500 resize-none"
                                    rows={4}
                                    placeholder="Tell us about yourself..."
                                />
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => {
                                        setIsEditing(false)
                                        setFormData({
                                            username: profile.username,
                                            phone: profile.phone || "",
                                            bio: profile.bio || ""
                                        })
                                    }}
                                    className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-2 rounded-lg font-semibold transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Contact Info */}
                <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-8">
                    <h2 className="text-2xl font-bold text-white mb-6">Contact Information</h2>

                    <div className="space-y-4">
                        <div className="flex items-center gap-4">
                            <Mail className="w-5 h-5 text-emerald-500" />
                            <div>
                                <p className="text-slate-400 text-sm">Email</p>
                                <p className="text-white font-medium">{profile.email}</p>
                            </div>
                        </div>

                        {profile.phone && (
                            <div className="flex items-center gap-4">
                                <Phone className="w-5 h-5 text-emerald-500" />
                                <div>
                                    <p className="text-slate-400 text-sm">Phone</p>
                                    <p className="text-white font-medium">{profile.phone}</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    )
}