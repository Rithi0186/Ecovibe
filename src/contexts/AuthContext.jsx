import { createContext, useContext, useEffect, useState } from 'react'
import { db } from '../lib/db'

const AuthContext = createContext({})

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)

const API_BASE = import.meta.env.VITE_API_URL || '/api'
const STORAGE_KEY_USER = 'ecovibe_active_user'
const STORAGE_KEY_PROFILE = 'ecovibe_active_profile'
const STORAGE_KEY_TOKEN = 'ecovibe_auth_token'
const STORAGE_KEY_ADMIN = 'ecovibe_admin_auth'

function readStoredSession() {
    try {
        const token = localStorage.getItem(STORAGE_KEY_TOKEN)
        const savedUser = localStorage.getItem(STORAGE_KEY_USER)
        const savedProfile = localStorage.getItem(STORAGE_KEY_PROFILE)
        const savedAdmin = localStorage.getItem(STORAGE_KEY_ADMIN) === 'true'
        if (!token || !savedUser) {
            return { user: null, profile: null, token: null, isAdminAuth: false }
        }
        return {
            user: JSON.parse(savedUser),
            profile: savedProfile ? JSON.parse(savedProfile) : null,
            token,
            isAdminAuth: savedAdmin
        }
    } catch {
        return { user: null, profile: null, token: null, isAdminAuth: false }
    }
}

export function AuthProvider({ children }) {
    const initial = readStoredSession()
    const [user, setUser] = useState(initial.user)
    const [profile, setProfile] = useState(initial.profile)
    const [token, setToken] = useState(initial.token)
    const [isAdminAuth, setIsAdminAuth] = useState(initial.isAdminAuth)
    const [loading, setLoading] = useState(false)

    function persistSession(nextUser, nextProfile, nextToken, nextAdmin) {
        setUser(nextUser)
        setProfile(nextProfile)
        setToken(nextToken)
        setIsAdminAuth(Boolean(nextAdmin))

        if (nextToken && nextUser) {
            localStorage.setItem(STORAGE_KEY_TOKEN, nextToken)
            localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(nextUser))
            if (nextProfile) {
                localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(nextProfile))
            }
            localStorage.setItem(STORAGE_KEY_ADMIN, nextAdmin ? 'true' : 'false')
        } else {
            localStorage.removeItem(STORAGE_KEY_TOKEN)
            localStorage.removeItem(STORAGE_KEY_USER)
            localStorage.removeItem(STORAGE_KEY_PROFILE)
            localStorage.removeItem(STORAGE_KEY_ADMIN)
        }
    }

    useEffect(() => {
        let isMounted = true
        async function syncProfile() {
            if (!user?.id || !token) return
            try {
                const res = await fetch(`${API_BASE}/auth/me?user_id=${encodeURIComponent(user.id)}`)
                if (res.status === 404 || res.status === 401) {
                    if (isMounted) persistSession(null, null, null, false)
                    return
                }
                if (res.ok) {
                    const remoteProfile = await res.json()
                    if (remoteProfile && isMounted) {
                        setProfile(remoteProfile)
                        localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(remoteProfile))
                    }
                }
            } catch {
                // Backend temporarily unreachable; retain cached authenticated session
            }
        }
        syncProfile()
        return () => { isMounted = false }
    }, [user?.id, token])

    async function signUp({ studentId, email, name, department, year, password }) {
        setLoading(true)
        try {
            const res = await fetch(`${API_BASE}/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    student_id: studentId,
                    email,
                    name,
                    department,
                    year: Number(year) || 1,
                    password
                })
            })
            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
                throw new Error(data.error || 'Could not create account')
            }
            persistSession(data.user, data.profile, data.token, false)
            return data
        } finally {
            setLoading(false)
        }
    }

    async function signIn({ identifier, studentId, password, mode = 'student' }) {
        setLoading(true)
        try {
            const resolvedIdentifier = (identifier ?? studentId ?? '').trim()
            const res = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identifier: resolvedIdentifier,
                    password,
                    mode
                })
            })
            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
                throw new Error(data.error || 'Invalid credentials')
            }
            const adminFlag = mode === 'admin' || data.profile?.role === 'admin'
            persistSession(data.user, data.profile, data.token, adminFlag)
            return data
        } finally {
            setLoading(false)
        }
    }

    async function signOut() {
        persistSession(null, null, null, false)
    }

    function setAdminAuth(val) {
        setIsAdminAuth(Boolean(val))
        localStorage.setItem(STORAGE_KEY_ADMIN, val ? 'true' : 'false')
    }

    function adminLogout() {
        persistSession(null, null, null, false)
    }

    async function updateProfile(updates) {
        if (!user) return
        const updated = { ...profile, ...updates }
        setProfile(updated)
        localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(updated))

        try {
            await db.update('profiles', user.id, updates)
        } catch (err) {
            console.warn('Could not persist profile updates to backend:', err?.message)
        }

        return updated
    }

    const value = {
        user,
        profile,
        token,
        loading,
        connectionError: false,
        signUp,
        signIn,
        signOut,
        updateProfile,
        fetchProfile: async () => {
            if (!user?.id) return
            try {
                const data = await db.getById('profiles', user.id)
                if (data) {
                    setProfile(data)
                    localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(data))
                }
            } catch {
                // Keep local
            }
        },
        isAdmin: isAdminAuth,
        isAdminAuth,
        setAdminAuth,
        adminLogout,
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}
