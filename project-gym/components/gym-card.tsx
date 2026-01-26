import Link from "next/link"
import { Star, MapPin } from "lucide-react"
import { Gym } from "@/lib/types"

interface GymCardProps {
  gym: Gym
}

export default function GymCard({ gym }: GymCardProps) {
  return (
    <Link href={`/gyms/${gym.id}`}>
      <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg overflow-hidden hover:border-emerald-500 transition-colors cursor-pointer group h-full">
        {/* Image */}
        <div
          className="h-40 bg-cover bg-center group-hover:scale-105 transition-transform"
          style={{
            backgroundImage: gym.photos?.length ? `url('${gym.photos[0].url}')` : 'url(/placeholder.svg)',
          }}
        />

        {/* Content */}
        <div className="p-4">
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-lg font-semibold text-white flex-1">{gym.name}</h3>
            <div className="flex items-center gap-1 bg-emerald-500/20 px-2 py-1 rounded">
              <Star className="w-4 h-4 text-emerald-500" />
              <span className="text-emerald-400 text-sm font-semibold">{gym.rating || 0}</span>
            </div>
          </div>

          <p className="text-slate-400 text-sm mb-3 flex items-center gap-1">
            <MapPin className="w-4 h-4" />
            {gym.address}
          </p>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-slate-400 text-sm">Distance</span>
              <span className="text-emerald-400 font-semibold">
                {gym.distance !== undefined ? `${gym.distance.toFixed(1)} km` : "N/A"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-sm">Reviews</span>
              <span className="text-slate-300 text-sm">{gym.reviews?.length || 0}</span>
            </div>
          </div>

          {/* Equipment Tags */}
          <div className="flex flex-wrap gap-2">
            {gym.equipment?.slice(0, 3).map((eq) => (
              <span key={eq.id} className="bg-slate-700/50 text-slate-300 text-xs px-2 py-1 rounded">
                {eq.name}
              </span>
            ))}
            {gym.equipment && gym.equipment.length > 3 && (
              <span className="bg-slate-700/50 text-slate-300 text-xs px-2 py-1 rounded">
                +{gym.equipment.length - 3}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
