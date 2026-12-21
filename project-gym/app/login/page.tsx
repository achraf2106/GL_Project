```tsx
"use client"

import type React from "react"
import { Suspense, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import {
  MapPin,
  Mail,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

type UserType = "user" | "manager"

interface ApiResponse {
  detail?: string
  access_token?: string
  user_type?: string
  email?: string
}

async function getApiResponse(response: Response): Promise<ApiResponse> {
  try {
    return await response.json()
  } catch {
    return {}
  }
}

function LoginForm() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const requestedType = searchParams.get("type")
  const userType: UserType =
    requestedType === "manager" ? "manager" : "user"

  const isSignup = searchParams.get("mode") === "signup"

  const [step, setStep] = useState<"credentials" | "otp">("credentials")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [name, setName] = useState("")
  const [otp, setOtp] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const redirectUser = async (token: string) => {
    localStorage.setItem("token", token)
    localStorage.removeItem("access_token")

    const meResponse = await fetch(`${API_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (meResponse.ok) {
      const meData = await getApiResponse(meResponse)

      const actualUserType = meData.user_type || userType
      localStorage.setItem("user_type", actualUserType)

      if (meData.email?.startsWith("admin@")) {
        router.replace("/dashboard/admin")
      } else if (actualUserType === "manager") {
        router.replace("/dashboard/manager")
      } else {
        router.replace("/dashboard/user")
      }

      return
    }

    // Fallback if /auth/me fails
    localStorage.setItem("user_type", userType)

    if (email.toLowerCase().startsWith("admin@")) {
      router.replace("/dashboard/admin")
    } else if (userType === "manager") {
      router.replace("/dashboard/manager")
    } else {
      router.replace("/dashboard/user")
    }
  }

  const handleCredentialsSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()

    setLoading(true)
    setError("")

    try {
      if (isSignup) {
        const response = await fetch(`${API_URL}/auth/register`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: name.trim(),
            email: email.trim(),
            password,
            user_type: userType,
          }),
        })

        const data = await getApiResponse(response)

        if (!response.ok) {
          throw new Error(data.detail || "Registration failed")
        }

        setStep("otp")
      } else {
        const response = await fetch(`${API_URL}/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        })

        const data = await getApiResponse(response)

        if (!response.ok) {
          throw new Error(data.detail || "Login failed")
        }

        if (!data.access_token) {
          throw new Error("The server did not return an access token")
        }

        await redirectUser(data.access_token)
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur s'est produite"
      )
    } finally {
      setLoading(false)
    }
  }

  const handleOtpSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()

    setLoading(true)
    setError("")

    try {
      // Verify email code
      const verifyResponse = await fetch(
        `${API_URL}/auth/verify-code`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            code: otp.trim(),
          }),
        }
      )

      const verifyData = await getApiResponse(verifyResponse)

      if (!verifyResponse.ok) {
        throw new Error(
          verifyData.detail || "Invalid verification code"
        )
      }

      // Login after successful verification
      const loginResponse = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      })

      const loginData = await getApiResponse(loginResponse)

      if (!loginResponse.ok) {
        throw new Error(loginData.detail || "Login failed")
      }

      if (!loginData.access_token) {
        throw new Error("The server did not return an access token")
      }

      await redirectUser(loginData.access_token)
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Code incorrect"
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">

        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 mb-8 cursor-pointer justify-center"
        >
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
            <MapPin className="w-5 h-5 text-white" />
          </div>

          <span className="text-xl font-bold text-white">
            DZ-Fit
          </span>
        </Link>

        {/* Card */}
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-8 mb-6">

          <h1 className="text-2xl font-bold text-white mb-2 text-center">
            {step === "otp"
              ? "Vérification Email"
              : isSignup
                ? "Créer un compte"
                : "Connexion"}
          </h1>

          <p className="text-slate-400 mb-6 text-center">
            {step === "otp"
              ? `Un code a été envoyé à ${email}`
              : userType === "user"
                ? "Espace Membre"
                : "Espace Gérant"}
          </p>

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="text-red-400 text-sm text-center">
                {error}
              </p>
            </div>
          )}

          {/* Credentials form */}
          {step === "credentials" ? (
            <form
              onSubmit={handleCredentialsSubmit}
              className="space-y-4"
            >

              {isSignup && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Nom complet
                  </label>

                  <div className="relative">
                    <User className="absolute left-3 top-3 w-5 h-5 text-slate-500" />

                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-slate-700 border border-slate-600 rounded-lg pl-10 pr-4 py-2 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                      placeholder="John Doe"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Email
                </label>

                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-5 h-5 text-slate-500" />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg pl-10 pr-4 py-2 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                    placeholder="vous@exemple.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Mot de passe
                </label>

                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-500" />

                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg pl-10 pr-4 py-2 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-white py-2 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
              >
                {loading ? "Envoi en cours..." : "Continuer"}

                {!loading && (
                  <ArrowRight className="w-4 h-4" />
                )}
              </button>

            </form>
          ) : (

            /* OTP form */
            <form
              onSubmit={handleOtpSubmit}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Code de vérification
                </label>

                <div className="relative">
                  <ShieldCheck className="absolute left-3 top-3 w-5 h-5 text-slate-500" />

                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg pl-10 pr-4 py-2 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 tracking-widest text-center text-lg"
                    placeholder="123456"
                    maxLength={6}
                    required
                  />
                </div>

                <p className="text-xs text-slate-500 mt-2 text-center">
                  Vérifiez votre email pour le code de vérification
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-white py-2 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
              >
                {loading
                  ? "Vérification..."
                  : "Vérifier & Se connecter"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep("credentials")
                  setOtp("")
                  setError("")
                }}
                className="w-full text-slate-400 hover:text-white text-sm mt-2"
              >
                Retour
              </button>
            </form>
          )}

          {/* Switch login / signup */}
          <div className="mt-6 text-center text-sm text-slate-400">
            {step === "credentials" &&
              (isSignup ? (
                <>
                  Déjà un compte ?{" "}
                  <Link
                    href={`/login?type=${userType}`}
                    className="text-emerald-500 hover:text-emerald-400 font-medium"
                  >
                    Se connecter
                  </Link>
                </>
              ) : (
                <>
                  Pas de compte ?{" "}
                  <Link
                    href={`/login?type=${userType}&mode=signup`}
                    className="text-emerald-500 hover:text-emerald-400 font-medium"
                  >
                    Créer un compte
                  </Link>
                </>
              ))}
          </div>
        </div>

        {/* Switch account type */}
        <div className="text-center text-sm text-slate-400">
          <p>
            Vous n'êtes pas{" "}
            {userType === "user" ? "membre" : "gérant"}?{" "}

            <Link
              href={`/login?type=${userType === "user" ? "manager" : "user"}`}
              className="text-emerald-500 hover:text-emerald-400 font-medium"
            >
              Changer de type de compte
            </Link>
          </p>
        </div>

      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
          Chargement...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
```