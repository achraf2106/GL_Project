"use client"

import { useState } from "react"
import Link from "next/link"
import { MapPin, Search, Star } from "lucide-react"

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex flex-col">
      {/* Navigation */}
      <nav className="flex items-center justify-between p-6 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
            <MapPin className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-white">DZ-Fit</span>
        </div>
        <Link href="/login" className="text-slate-400 hover:text-white transition-colors">
          Se connecter
        </Link>
      </nav>

      {/* Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-20">
        <div className="max-w-2xl text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">Trouvez Votre Salle de Sport Idéale</h1>
          <p className="text-xl text-slate-300 mb-12">
            Découvrez les centres de fitness près de chez vous avec des informations détaillées sur les équipements, les cours et les avis de la communauté.
          </p>

          <div className="grid md:grid-cols-2 gap-6 mb-12">
            <Link href="/login?type=user">
              <button className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-4 rounded-lg font-semibold transition-colors">
                Je cherche une salle
              </button>
            </Link>
            <Link href="/login?type=manager">
              <button className="w-full bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-lg font-semibold transition-colors border border-slate-700">
                Je gère une salle
              </button>
            </Link>
          </div>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
              <MapPin className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
              <h3 className="font-semibold text-white mb-2">Trouvez à Proximité</h3>
              <p className="text-slate-400 text-sm">Découvrez les salles les plus proches avec la distance en temps réel</p>
            </div>
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
              <Search className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
              <h3 className="font-semibold text-white mb-2">Filtres Intelligents</h3>
              <p className="text-slate-400 text-sm">Filtrez par équipements, cours et services</p>
            </div>
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
              <Star className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
              <h3 className="font-semibold text-white mb-2">Avis Communauté</h3>
              <p className="text-slate-400 text-sm">Lisez les avis authentiques de vrais membres</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800 px-6 py-4 text-center text-slate-400 text-sm">
        <p>&copy; 2025 DZ-Fit. Découvrez le centre de fitness parfait pour vous.</p>
      </footer>
    </div>
  )
}
