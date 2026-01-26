"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, Save, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/lib/api"
import { EQUIPMENT_LIST, SERVICES_LIST } from "@/lib/gym-constants"

export default function EditGymPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [gymId, setGymId] = useState<number | null>(null)

  // EMPTY INITIAL STATE - NO HARDCODED DATA!
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    phone: "",
    email: "",
    description: "",
    opening_hours: "", // Fixed: was "openingHours" in form
    equipment: [] as string[],
    services: [] as string[],
    latitude: 0,
    longitude: 0,
  })

  useEffect(() => {
    fetchGymData()
  }, [])

  const fetchGymData = async () => {
    try {
      setLoading(true)
      
      // 1. Check if user is authenticated
      try {
        await api.getCurrentUser()
      } catch (error) {
        router.push("/login")
        return
      }

      // 2. Fetch gyms from BACKEND
      const gyms = await api.getMyGyms()
      
      if (gyms.length > 0) {
        const gym = gyms[0]
        setGymId(gym.id)
        
        // 3. Fetch all related data from BACKEND
        const [equipmentRes, servicesRes] = await Promise.all([
          api.getGymEquipment(gym.id).catch(() => []),
          api.getGymServices(gym.id).catch(() => [])
        ])

        // 4. Set form data from REAL DATABASE
        setFormData({
          name: gym.name || "",
          address: gym.address || "",
          phone: gym.phone || "",
          email: gym.email || "",
          description: gym.description || "",
          opening_hours: gym.opening_hours || "", // Match state key
          equipment: equipmentRes.map((e: any) => e.name) || [],
          services: servicesRes.map((s: any) => s.name) || [],
          latitude: gym.latitude || 0,
          longitude: gym.longitude || 0,
        })
      }
      // If no gym exists, form stays empty for user to fill

    } catch (error: any) {
      console.error("Failed to fetch gym:", error)
      toast.error(error.message || "Failed to load gym data")
    } finally {
      setLoading(false)
    }
  }

  const handleEquipmentToggle = (item: string) => {
    setFormData((prev) => ({
      ...prev,
      equipment: prev.equipment.includes(item) ? prev.equipment.filter((e) => e !== item) : [...prev.equipment, item],
    }))
  }

  const handleServiceToggle = (item: string) => {
    setFormData((prev) => ({
      ...prev,
      services: prev.services.includes(item) ? prev.services.filter((s) => s !== item) : [...prev.services, item],
    }))
  }

  const handleSave = async () => {
    // VALIDATION
    if (!formData.name || !formData.address) {
      toast.error("Name and address are required")
      return
    }

    try {
      setSaving(true)
      
      const gymPayload = {
        name: formData.name,
        address: formData.address,
        latitude: formData.latitude,
        longitude: formData.longitude,
        phone: formData.phone,
        email: formData.email,
        description: formData.description,
        women_only: false
      }

      let savedGymId = gymId

      if (gymId) {
        // UPDATE existing gym in DATABASE
        await api.updateGym(gymId, gymPayload)
        toast.success("Gym updated in database!")
      } else {
        // CREATE new gym in DATABASE
        const result = await api.createGym(gymPayload)
        savedGymId = result.id
        setGymId(savedGymId)
        toast.success("Gym created in database!")
      }

      // SAVE EQUIPMENT to DATABASE
      if (savedGymId) {
        try {
          // Clear existing equipment first (if updating)
          if (gymId) {
            const existingEquipment = await api.getGymEquipment(savedGymId)
            for (const eq of existingEquipment) {
              try {
                const equipmentId = eq.id || eq.equipment_id
                const response = await api.delete(`/equipment/${equipmentId}`)
                if (!response.ok) {
                  console.warn("Failed to delete equipment:", equipmentId)
                }
              } catch (e) {
                console.warn("Failed to delete equipment:", e)
              }
            }
          }
          
          // Add new equipment
          for (const item of formData.equipment) {
            const response = await api.post(`/equipment/gyms/${savedGymId}/equipment`, {
              name: item,
              category: "general",
              description: item
            })
            if (!response.ok) {
              console.warn("Failed to add equipment:", item)
            }
          }
        } catch (error) {
          console.error("Equipment update failed:", error)
          toast.warning("Gym saved but equipment update failed")
        }
      }
      // Inside handleSave function, after equipment update:

      // SAVE SERVICES to DATABASE
      if (savedGymId) {
      try {
    // Clear existing services
       await api.deleteAllServices(savedGymId)
    
    // Add new services
      for (const item of formData.services) {
        await api.addService({
        name: item,
        category: "general",
        description: item,
        gym_id: savedGymId
       })
     }
      } catch (error) {
      console.error("Services update failed:", error)
      toast.warning("Gym saved but services update failed")
    }}

      // Redirect to dashboard after successful save
      toast.success("Gym saved successfully!")
      router.push('/dashboard/manager')
      router.refresh()

    } catch (error: any) {
      toast.error(`Database error: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  // Add loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        <span className="ml-3 text-white">Loading gym data...</span>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/dashboard/manager">
            <button className="text-slate-400 hover:text-white transition-colors">
              <ChevronLeft className="w-6 h-6" />
            </button>
          </Link>
          <h1 className="text-white font-semibold">Edit Gym Profile</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Basic Info */}
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-white mb-6">Basic Information</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-slate-300 font-medium mb-2">Gym Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-2">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-medium mb-2">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-2">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-2">Opening Hours</label>
                <input
                  type="text"
                  value={formData.opening_hours}
                  onChange={(e) => setFormData({ ...formData, opening_hours: e.target.value })}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                  placeholder="e.g. 06:00 - 22:00"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500 resize-none"
                  rows={4}
                />
              </div>
            </div>
          </div>

          {/* Equipment */}
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-white mb-6">Equipment & Facilities</h2>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {EQUIPMENT_LIST.map((item) => (
                <button
                  key={item}
                  onClick={() => handleEquipmentToggle(item)}
                  className={`px-4 py-3 rounded-lg font-medium transition-colors ${
                    formData.equipment.includes(item)
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Services */}
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-white mb-6">Services</h2>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {SERVICES_LIST.map((item) => (
                <button
                  key={item}
                  onClick={() => handleServiceToggle(item)}
                  className={`px-4 py-3 rounded-lg font-medium transition-colors ${
                    formData.services.includes(item)
                      ? "bg-blue-500 text-white"
                      : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Link href="/dashboard/manager" className="flex-1">
              <button className="w-full bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-semibold transition-colors">
                Cancel
              </button>
            </Link>
            <button 
              onClick={handleSave}
              disabled={saving}
              className="flex-1 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
