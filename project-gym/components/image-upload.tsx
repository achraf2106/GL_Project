"use client"

import { useState, useRef } from "react"
import { Upload, X, Loader2 } from "lucide-react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

interface ImageUploadProps {
    images: string[]
    onChange: (images: string[]) => void
    maxImages?: number
    gymId?: number  // Add gym ID for uploads
}

export default function ImageUpload({ images, onChange, maxImages = 5, gymId }: ImageUploadProps) {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [uploading, setUploading] = useState(false)

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            await processFiles(Array.from(e.target.files))
        }
    }

    const processFiles = async (files: File[]) => {
        if (!gymId) {
            alert('Please save the gym first before uploading images')
            return
        }

        if (images.length + files.length > maxImages) {
            alert(`Maximum ${maxImages} images allowed`)
            return
        }

        setUploading(true)
        const token = localStorage.getItem('authToken')
        const newImages = [...images]

        try {
            for (const file of files) {
                const formData = new FormData()
                formData.append('file', file)

                const response = await fetch(
                    `${API_BASE_URL}/photos/gyms/${gymId}/photos`,
                    {
                        method: 'POST',
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        body: formData,
                    }
                )

                if (response.ok) {
                    const photo = await response.json()
                    newImages.push(photo.url)
                } else {
                    console.error('Failed to upload image')
                }
            }

            onChange(newImages)
        } catch (error) {
            console.error('Upload error:', error)
            alert('Failed to upload images')
        } finally {
            setUploading(false)
        }
    }

    const removeImage = async (index: number) => {
        // TODO: Call DELETE /photos/{photo_id} to remove from Cloudinary
        const newImages = [...images]
        newImages.splice(index, 1)
        onChange(newImages)
    }

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
    }

    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            await processFiles(Array.from(e.dataTransfer.files))
        }
    }

    return (
        <div className="space-y-4">
            <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
                    isDragging ? "border-emerald-500 bg-emerald-500/10" : "border-slate-700 hover:border-emerald-500/50 hover:bg-slate-800/50"
                } ${uploading || !gymId ? 'opacity-50 cursor-not-allowed' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !uploading && gymId && fileInputRef.current?.click()}
            >
                <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={uploading || !gymId}
                />
                <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center">
                        {uploading ? (
                            <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
                        ) : (
                            <Upload className="w-6 h-6 text-emerald-500" />
                        )}
                    </div>
                    <p className="text-slate-300 font-medium">
                        {uploading ? 'Uploading...' : gymId ? 'Click to upload or drag and drop' : 'Save gym first to upload images'}
                    </p>
                    <p className="text-slate-500 text-sm">PNG, JPG or GIF (max {maxImages} images)</p>
                </div>
            </div>

            {images.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {images.map((url, index) => (
                        <div key={index} className="relative group aspect-video bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
                            <img
                                src={url}
                                alt={`Upload ${index + 1}`}
                                className="w-full h-full object-cover"
                            />
                            <button
                                onClick={(e) => {
                                    e.stopPropagation()
                                    removeImage(index)
                                }}
                                className="absolute top-2 right-2 p-1 bg-red-500/80 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}