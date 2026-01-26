import Link from "next/link"
import { Edit, Trash2 } from "lucide-react"

interface GymManagerCardProps {
  gym: {
    id: number
    name: string
    address: string
    rating: number
    members: number
    image: string
  }
}

export default function GymManagerCard({ gym }: GymManagerCardProps) {
  return (
    <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg overflow-hidden">
      <div
        className="h-40 bg-cover bg-center"
        style={{
          backgroundImage: `url('${gym.image}')`,
        }}
      />

      <div className="p-4">
        <h3 className="text-lg font-semibold text-white mb-2">{gym.name}</h3>
        <p className="text-slate-400 text-sm mb-4">{gym.address}</p>

        <div className="flex gap-2">
          <Link href={`/dashboard/manager/gym/${gym.id}/edit`} className="flex-1">
            <button className="w-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors">
              <Edit className="w-4 h-4" />
              Edit
            </button>
          </Link>
          <button className="flex-1 bg-red-500/20 hover:bg-red-500/30 text-red-300 py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors">
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}
