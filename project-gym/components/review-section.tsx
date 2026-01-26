"use client"

import { useState, useEffect } from "react"
import { Star, Send, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface DetailedRatings {
  cleanliness: number
  equipment: number
  staff: number
  atmosphere: number
  value: number
}

interface Review {
  id: number
  rating: number
  comment: string
  detailed_ratings: DetailedRatings | null
  created_at: string
  user: {
    username: string
  }
}

interface ReviewSectionProps {
  gymId: number
  currentRating: number
}

const CRITERIA = [
  { key: "cleanliness", label: "Cleanliness" },
  { key: "equipment", label: "Equipment" },
  { key: "staff", label: "Staff" },
  { key: "atmosphere", label: "Atmosphere" },
  { key: "value", label: "Value" },
] as const

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function ReviewSection({ gymId, currentRating }: ReviewSectionProps) {
  const [ratings, setRatings] = useState<DetailedRatings>({
    cleanliness: 5,
    equipment: 5,
    staff: 5,
    atmosphere: 5,
    value: 5,
  })
  const [comment, setComment] = useState("")
  const [reviews, setReviews] = useState<Review[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch reviews on mount
  useEffect(() => {
    fetchReviews()
  }, [gymId])

  const fetchReviews = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/reviews/gyms/${gymId}/reviews`)
      if (response.ok) {
        const data = await response.json()
        setReviews(data)
      }
    } catch (error) {
      console.error('Failed to fetch reviews:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!comment.trim()) {
      toast.error("Please write a comment")
      return
    }

    // Calculate average rating
    const average = Object.values(ratings).reduce((a, b) => a + b, 0) / 5

    setIsSubmitting(true)

    try {
      const token = localStorage.getItem('authToken')
      
      if (!token) {
        toast.error("Please login to leave a review")
        return
      }

      const response = await fetch(
        `${API_BASE_URL}/reviews/gyms/${gymId}/reviews`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            rating: average,
            comment: comment,
            detailed_ratings: ratings
          })
        }
      )

      if (response.ok) {
        toast.success('Review posted successfully!')
        setComment("")
        setRatings({ cleanliness: 5, equipment: 5, staff: 5, atmosphere: 5, value: 5 })
        fetchReviews() // Refresh reviews
      } else {
        const error = await response.json()
        toast.error(error.detail || 'Failed to post review')
      }
    } catch (error) {
      console.error('Error posting review:', error)
      toast.error('Failed to post review')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRatingChange = (criteria: keyof DetailedRatings, value: number) => {
    setRatings(prev => ({ ...prev, [criteria]: value }))
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) return "Today"
    if (diffDays === 1) return "Yesterday"
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
    return `${Math.floor(diffDays / 30)} months ago`
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
      <h3 className="text-2xl font-bold text-white mb-6">Reviews & Ratings</h3>

      {/* Write Review */}
      <div className="mb-8 pb-8 border-b border-slate-700">
        <h4 className="text-lg font-semibold text-white mb-4">Leave a Review</h4>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {CRITERIA.map(({ key, label }) => (
            <div key={key}>
              <label className="block text-slate-400 text-sm mb-2">{label}</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRatingChange(key, star)}
                    className="text-2xl transition-transform hover:scale-110 focus:outline-none"
                  >
                    {star <= ratings[key] ? "⭐" : "☆"}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mb-4">
          <label className="block text-slate-400 text-sm mb-2">Comment</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience at this gym..."
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 resize-none"
            rows={4}
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-white px-6 py-2 rounded-lg font-semibold flex items-center gap-2 transition-colors"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Submit Review
            </>
          )}
        </button>
      </div>

      {/* Reviews List */}
      <div className="space-y-6">
        <h4 className="text-lg font-semibold text-white">Recent Reviews</h4>
        
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
          </div>
        ) : reviews.length === 0 ? (
          <p className="text-slate-400 text-center py-8">No reviews yet. Be the first to review!</p>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="border-b border-slate-700 pb-6 last:border-b-0">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-white font-semibold">{review.user?.username || "Anonymous"}</p>
                    <span className="text-slate-500 text-sm">• {formatDate(review.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {[...Array(Math.round(review.rating))].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-emerald-500 text-emerald-500" />
                    ))}
                    <span className="text-white font-bold ml-2">{review.rating.toFixed(1)}</span>
                  </div>
                </div>
              </div>

              {/* Detailed Ratings Breakdown */}

             {review.detailed_ratings && (
             <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-4 bg-slate-800/30 p-3 rounded-lg">
             {CRITERIA.map(({ key, label }) => {
             const ratingValue = review.detailed_ratings?.[key as keyof DetailedRatings]
             return (
             <div key={key} className="text-xs">
             <span className="text-slate-400 block mb-1">{label}</span>
             <div className="flex items-center gap-1">
             <Star className="w-3 h-3 fill-emerald-500/50 text-emerald-500/50" />
             <span className="text-slate-200">
              {ratingValue ?? 0}
            </span>
          </div>
        </div>
      )
    })}
  </div>
)}

              <p className="text-slate-300">{review.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}