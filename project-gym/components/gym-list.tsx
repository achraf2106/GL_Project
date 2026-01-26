import { Gym } from "@/lib/types"
import GymCard from "./gym-card"

interface GymListProps {
    gyms: Gym[]
}

export default function GymList({ gyms }: GymListProps) {
    if (gyms.length === 0) {
        return (
            <div className="text-center py-12 text-slate-400">
                <p>No gyms found matching your criteria.</p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center text-sm text-slate-400 px-1">
                <span>{gyms.length} gyms found</span>
                <span>Sorted by distance</span>
            </div>
            <div className="space-y-4">
                {gyms.map((gym) => (
                    <GymCard key={gym.id} gym={gym} />
                ))}
            </div>
        </div>
    )
}
