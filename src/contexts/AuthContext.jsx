import { createContext, useContext, useEffect, useState } from 'react'
import { db } from '../lib/db'

const AuthContext = createContext({})

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)

const STORAGE_KEY_USER = 'ecovibe_active_user'
const STORAGE_KEY_PROFILE = 'ecovibe_active_profile'

const DEFAULT_USER = {
    id: 'student-eco-001',
    email: 'student@ecovibe.campus',
    name: 'Eco Student',
}

const DEFAULT_PROFILE = {
    id: 'student-eco-001',
    student_id: 'ECO2026',
    name: 'Eco Student',
    contact_email: 'student@ecovibe.campus',
    department: 'Environmental Science',
    year: 3,
    eco_points: 120,
    streak: 5,
    role: 'student',
    avatar_url: null,
    created_at: new Date().toISOString()
}

export function AuthProvider({ children }) {
    // Initialise with stored or default user/profile so authentication is never a blocker
    const [user, setUser] = useState(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY_USER)
            return saved ? JSON.parse(saved) : DEFAULT_USER
        } catch {
            return DEFAULT_USER
        }
    })

    const [profile, setProfile] = useState(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY_PROFILE)
            return saved ? JSON.parse(saved) : DEFAULT_PROFILE
        } catch {
            return DEFAULT_PROFILE
        }
    })

    const [loading] = useState(false)
    const [isAdminAuth, setIsAdminAuth] = useState(true)

    // Save to localStorage whenever user or profile updates
    useEffect(() => {
        if (user) {
            localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user))
        }
    }, [user])

    useEffect(() => {
        if (profile) {
            localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile))
        }
    }, [profile])

    // Load profile from database/backend if available
    useEffect(() => {
        let isMounted = true
        async function syncProfile() {
            if (!user?.id) return
            try {
                const remoteProfile = await db.getById('profiles', user.id)
                if (remoteProfile && isMounted) {
                    setProfile(prev => ({ ...prev, ...remoteProfile }))
                }
            } catch {
                // If backend is not available yet, local state remains active seamlessly
            }
        }
        syncProfile()
        return () => { isMounted = false }
    }, [user?.id])

    async function signUp({ studentId, email, name, department, year }) {
        const cleanStudentId = (studentId || 'ECO2026').trim()
        const loginEmail = email ? email.trim().toLowerCase() : `${cleanStudentId.toLowerCase()}@ecovibe.campus`
        const newUserId = `student-${cleanStudentId.toLowerCase().replace(/[^a-z0-9]/g, '')}`

        const newUser = {
            id: newUserId,
            email: loginEmail,
            name: name || 'Eco Student'
        }

        const newProfile = {
            id: newUserId,
            student_id: cleanStudentId,
            contact_email: loginEmail,
            name: name || 'Eco Student',
            department: department || 'Environmental Science',
            year: Number(year) || 1,
            eco_points: 10,
            streak: 1,
            role: 'student',
            created_at: new Date().toISOString()
        }

        setUser(newUser)
        setProfile(newProfile)

        try {
            await db.insert('profiles', newProfile)
        } catch (err) {
            console.warn('Could not persist profile to backend:', err?.message)
        }

        return { user: newUser, profile: newProfile }
    }

    async function signIn({ studentId }) {
        const cleanId = (studentId || 'ECO2026').trim()
        const resolvedUserId = cleanId === 'admin' ? 'admin-001' : `student-${cleanId.toLowerCase().replace(/[^a-z0-9]/g, '')}`

        const resolvedUser = {
            id: resolvedUserId,
            email: `${cleanId.toLowerCase()}@ecovibe.campus`,
            name: cleanId === 'admin' ? 'Campus Admin' : (profile?.name || cleanId)
        }

        const resolvedProfile = cleanId === 'admin' ? {
            id: 'admin-001',
            student_id: 'ADMIN',
            contact_email: 'admin@ecovibe.campus',
            name: 'Campus Admin',
            department: 'Sustainability Office',
            year: 4,
            eco_points: 500,
            streak: 10,
            role: 'admin',
            created_at: new Date().toISOString()
        } : {
            ...profile,
            id: resolvedUserId,
            student_id: cleanId,
        }

        setUser(resolvedUser)
        setProfile(resolvedProfile)
        if (cleanId === 'admin') setIsAdminAuth(true)

        return { user: resolvedUser, profile: resolvedProfile }
    }

    async function signOut() {
        // In no-auth mode, reset to standard demo student profile
        setUser(DEFAULT_USER)
        setProfile(DEFAULT_PROFILE)
        setIsAdminAuth(true)
    }

    function setAdminAuth(val) {
        setIsAdminAuth(val)
    }

    function adminLogout() {
        setIsAdminAuth(false)
    }

    async function updateProfile(updates) {
        if (!user) return
        const updated = { ...profile, ...updates }
        setProfile(updated)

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
        loading,
        connectionError: false,
        signUp,
        signIn,
        signOut,
        updateProfile,
        fetchProfile: async () => {
            if (!user) return
            try {
                const data = await db.getById('profiles', user.id)
                if (data) setProfile(data)
            } catch {
                // Keep local
            }
        },
        isAdmin: isAdminAuth, // Always allow admin view during no-auth mode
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
