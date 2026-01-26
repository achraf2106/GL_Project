"use client"

import { Search, Filter, X, Clock, Dumbbell, Calendar } from "lucide-react"
import { useState } from "react"
import { COURSE_TYPES, DAYS_OF_WEEK } from "../lib/gym-constants"

interface GymFiltersProps {
    onSearchChange: (query: string) => void
    onFilterChange: (filters: FilterState) => void
}

export interface FilterState {
    services: string[]
    equipment: string[]
    maxPrice: number | null
    openNow: boolean
    classType: string | null
    classDay: string | null
    classTime: string | null
}

const SERVICES = ["Personal Training", "Group Classes", "Nutrition Consultation", "CrossFit Classes", "Swimming Lessons", "Spa", "Massage"]
const EQUIPMENT = ["Technogym", "Free Weights", "Cardio Area", "Pool", "Sauna", "CrossFit Rig", "Yoga Studio"]

export default function GymFilters({ onSearchChange, onFilterChange }: GymFiltersProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [filters, setFilters] = useState<FilterState>({
        services: [],
        equipment: [],
        maxPrice: null,
        openNow: false,
        classType: null,
        classDay: null,
        classTime: null,
    })

    const handleServiceToggle = (service: string) => {
        const newServices = filters.services.includes(service)
            ? filters.services.filter((s) => s !== service)
            : [...filters.services, service]

        const newFilters = { ...filters, services: newServices }
        setFilters(newFilters)
        onFilterChange(newFilters)
    }

    const handleEquipmentToggle = (item: string) => {
        const newEquipment = filters.equipment.includes(item)
            ? filters.equipment.filter((e) => e !== item)
            : [...filters.equipment, item]

        const newFilters = { ...filters, equipment: newEquipment }
        setFilters(newFilters)
        onFilterChange(newFilters)
    }

    const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const price = e.target.value ? parseInt(e.target.value) : null
        const newFilters = { ...filters, maxPrice: price }
        setFilters(newFilters)
        onFilterChange(newFilters)
    }

    const handleOpenNowToggle = () => {
        const newFilters = { ...filters, openNow: !filters.openNow }
        setFilters(newFilters)
        onFilterChange(newFilters)
    }

    return (
        <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                    type="text"
                    placeholder="Search gyms..."
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors"
                />
            </div>

            {/* Mobile Filter Toggle */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="md:hidden w-full flex items-center justify-center gap-2 bg-slate-800 border border-slate-700 text-white py-2 rounded-lg"
            >
                <Filter className="w-4 h-4" />
                Filters
            </button>

            {/* Filters Container */}
            <div className={`${isOpen ? "block" : "hidden"} md:block space-y-6 bg-slate-800/50 p-4 rounded-lg border border-slate-700`}>

                {/* Open Now */}
                <label className="flex items-center gap-2 text-white cursor-pointer p-2 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors">
                    <input
                        type="checkbox"
                        checked={filters.openNow}
                        onChange={handleOpenNowToggle}
                        className="rounded border-slate-600 bg-slate-700 text-emerald-500 focus:ring-emerald-500"
                    />
                    <Clock className="w-4 h-4 text-emerald-500" />
                    <span className="font-semibold">Open Now</span>
                </label>

                {/* Equipment */}
                <div>
                    <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                        <Dumbbell className="w-4 h-4 text-emerald-500" />
                        Equipment
                    </h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700">
                        {EQUIPMENT.map((item) => (
                            <label key={item} className="flex items-center gap-2 text-slate-300 cursor-pointer hover:text-white">
                                <input
                                    type="checkbox"
                                    checked={filters.equipment.includes(item)}
                                    onChange={() => handleEquipmentToggle(item)}
                                    className="rounded border-slate-600 bg-slate-700 text-emerald-500 focus:ring-emerald-500"
                                />
                                <span className="text-sm">{item}</span>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Services */}
                <div>
                    <h3 className="text-white font-semibold mb-3">Services</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700">
                        {SERVICES.map((service) => (
                            <label key={service} className="flex items-center gap-2 text-slate-300 cursor-pointer hover:text-white">
                                <input
                                    type="checkbox"
                                    checked={filters.services.includes(service)}
                                    onChange={() => handleServiceToggle(service)}
                                    className="rounded border-slate-600 bg-slate-700 text-emerald-500 focus:ring-emerald-500"
                                />
                                <span className="text-sm">{service}</span>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Price Range */}
                <div>
                    <h3 className="text-white font-semibold mb-3">Max Monthly Price</h3>
                    <input
                        type="range"
                        min="2000"
                        max="15000"
                        step="500"
                        value={filters.maxPrice || 15000}
                        onChange={handlePriceChange}
                        className="w-full accent-emerald-500"
                    />
                    <div className="flex justify-between text-xs text-slate-400 mt-1">
                        <span>2000 DZD</span>
                        <span>{filters.maxPrice ? `${filters.maxPrice} DZD` : "Any"}</span>
                    </div>
                </div>

                {/* Class Filters */}
                <div>
                    <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-emerald-500" />
                        Class Schedule
                    </h3>
                    <div className="space-y-3">
                        <select
                            value={filters.classType || ""}
                            onChange={(e) => {
                                const newFilters = { ...filters, classType: e.target.value || null }
                                setFilters(newFilters)
                                onFilterChange(newFilters)
                            }}
                            className="w-full bg-slate-700 border border-slate-600 text-white rounded px-3 py-2 focus:outline-none focus:border-emerald-500"
                        >
                            <option value="">Any Class Type</option>
                            {COURSE_TYPES.map((type) => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </select>

                        <div className="grid grid-cols-2 gap-2">
                            <select
                                value={filters.classDay || ""}
                                onChange={(e) => {
                                    const newFilters = { ...filters, classDay: e.target.value || null }
                                    setFilters(newFilters)
                                    onFilterChange(newFilters)
                                }}
                                className="w-full bg-slate-700 border border-slate-600 text-white rounded px-3 py-2 focus:outline-none focus:border-emerald-500"
                            >
                                <option value="">Any Day</option>
                                {DAYS_OF_WEEK.map((day) => (
                                    <option key={day} value={day}>{day}</option>
                                ))}
                            </select>

                            <input
                                type="time"
                                value={filters.classTime || ""}
                                onChange={(e) => {
                                    const newFilters = { ...filters, classTime: e.target.value || null }
                                    setFilters(newFilters)
                                    onFilterChange(newFilters)
                                }}
                                className="w-full bg-slate-700 border border-slate-600 text-white rounded px-3 py-2 focus:outline-none focus:border-emerald-500"
                            />
                        </div>
                        <p className="text-xs text-slate-400">Find classes starting after this time</p>
                    </div>
                </div>
            </div>
        </div>
    )
}
