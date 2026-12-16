import { createContext, useContext, useEffect, useState } from 'react'
import { db } from '../lib/db'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const AuthContext = createContext({})

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)

const RAW_API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')
const API_BASE = RAW_API_URL
    ? (RAW_API_URL.endsWith('/api') ? RAW_API_URL : `${RAW_API_URL}/api`)
    : '/api'
const SHOULD_CALL_API = !isSupabaseConfigured && (import.meta.env.DEV || Boolean(RAW_API_URL))
const STORAGE_KEY_USER = 'ecovibe_active_user'
const STORAGE_KEY_PROFILE = 'ecovibe_active_profile'
const STORAGE_KEY_TOKEN = 'ecovibe_auth_token'
const STORAGE_KEY_ADMIN = 'ecovibe_admin_auth'
const STORAGE_KEY_LOCAL_CREDENTIALS = 'ecovibe_local_credentials'

const DEFAULT_FALLBACK_PROFILES = [
    {
        id: 'student-eco-001',
        student_id: 'ECO2026',
        name: 'Eco Student',
        contact_email: 'student@ecovibe.campus',
        department: 'Environmental Science',
        year: 3,
        eco_points: 0,
        streak: 0,
        role: 'student',
        created_at: '2026-12-05T17:44:45.602Z'
    },
    {
        id: 'admin-001',
        student_id: 'ADMIN',
        name: 'Campus Admin',
        contact_email: 'admin@ecovibe.campus',
        department: 'Sustainability Office',
        year: 4,
        eco_points: 0,
        streak: 0,
        role: 'admin',
        created_at: '2026-12-05T17:44:45.602Z'
    }
]

function getLocalProfiles() {
    try {
        const saved = localStorage.getItem('ecovibe_db_profiles')
        if (saved) {
            const parsed = JSON.parse(saved)
            if (Array.isArray(parsed) && parsed.length > 0) {
                const existingIds = new Set(parsed.map((item) => item?.id))
                const missingDefaults = DEFAULT_FALLBACK_PROFILES.filter((item) => !existingIds.has(item.id))
                if (missingDefaults.length > 0) {
                    const merged = [...parsed, ...missingDefaults]
                    localStorage.setItem('ecovibe_db_profiles', JSON.stringify(merged))
                    return merged
                }
                return parsed
            }
        }
    } catch {
        // Ignore parse error
    }
    localStorage.setItem('ecovibe_db_profiles', JSON.stringify(DEFAULT_FALLBACK_PROFILES))
    return [...DEFAULT_FALLBACK_PROFILES]
}

function saveLocalProfiles(profiles) {
    localStorage.setItem('ecovibe_db_profiles', JSON.stringify(profiles))
}

function getLocalCredentials() {
    const defaults = {
        'student-eco-001': '123456',
        'admin-001': '123456'
    }
    try {
        const saved = localStorage.getItem(STORAGE_KEY_LOCAL_CREDENTIALS)
        if (saved) {
            return { ...defaults, ...JSON.parse(saved) }
        }
    } catch {
        // Ignore parse error
    }
    localStorage.setItem(STORAGE_KEY_LOCAL_CREDENTIALS, JSON.stringify(defaults))
    return defaults
}

function saveLocalCredential(userId, password) {
    const creds = getLocalCredentials()
    creds[userId] = password
    localStorage.setItem(STORAGE_KEY_LOCAL_CREDENTIALS, JSON.stringify(creds))
}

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

async function callAuthBackend(path, options = {}) {
    if (!SHOULD_CALL_API) {
        return { backendReachable: false }
    }
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 3500)
    try {
        const res = await fetch(`${API_BASE}${path}`, {
            ...options,
            signal: controller.signal
        })
        clearTimeout(timeout)
        const contentType = res.headers.get('content-type') || ''
        if (
            res.status === 405
            || !contentType.includes('application/json')
            || (res.status === 404 && !path.startsWith('/auth/me') && !path.startsWith('/auth/reset-password'))
        ) {
            return { backendReachable: false }
        }
        const data = await res.json().catch(() => ({}))
        return { backendReachable: true, res, data }
    } catch {
        clearTimeout(timeout)
        return { backendReachable: false }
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
            if (!user?.id || !token || String(token).startsWith('local-')) return
            if (isSupabaseConfigured) {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', user.id)
                    .maybeSingle()
                if (error) return
                if (!data) {
                    if (isMounted) persistSession(null, null, null, false)
                    return
                }
                if (isMounted) {
                    setProfile(data)
                    localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(data))
                }
                return
            }
            const result = await callAuthBackend(`/auth/me?user_id=${encodeURIComponent(user.id)}`)
            if (!result.backendReachable) return
            if (result.res.status === 404 || result.res.status === 401) {
                if (isMounted) persistSession(null, null, null, false)
                return
            }
            if (result.res.ok && result.data && isMounted) {
                setProfile(result.data)
                localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(result.data))
            }
        }
        syncProfile()
        return () => { isMounted = false }
    }, [user?.id, token])

    async function signUp({ studentId, email, name, department, year, password }) {
        setLoading(true)
        try {
            const cleanStudentId = (studentId || '').trim()
            const cleanEmail = (email || '').trim().toLowerCase()
            const cleanName = (name || '').trim()

            if (isSupabaseConfigured) {
                const { data: createdProfile, error } = await supabase.rpc('ecovibe_signup', {
                    p_student_id: cleanStudentId,
                    p_name: cleanName,
                    p_email: cleanEmail,
                    p_department: department || '',
                    p_year: Number(year) || 1,
                    p_password: password
                })
                if (error) throw new Error(error.message || 'Could not create account')
                const sbUser = {
                    id: createdProfile.id,
                    email: createdProfile.contact_email,
                    name: createdProfile.name,
                    role: createdProfile.role || 'student'
                }
                const sbToken = `sb-${Date.now()}`
                persistSession(sbUser, createdProfile, sbToken, false)
                return { user: sbUser, profile: createdProfile, token: sbToken }
            }

            const result = await callAuthBackend('/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    student_id: cleanStudentId,
                    email: cleanEmail,
                    name: cleanName,
                    department,
                    year: Number(year) || 1,
                    password
                })
            })

            if (result.backendReachable) {
                if (!result.res.ok) {
                    throw new Error(result.data.error || 'Could not create account')
                }
                persistSession(result.data.user, result.data.profile, result.data.token, false)
                return result.data
            }

            // Static/Vercel fallback auth store
            if (!cleanStudentId || !cleanName || !cleanEmail || !password) {
                throw new Error('Roll number, name, email, and password are required')
            }
            if (password.length < 6) {
                throw new Error('Password must be at least 6 characters')
            }
            const profiles = getLocalProfiles()
            if (profiles.some(p => (p.student_id || '').toLowerCase() === cleanStudentId.toLowerCase())) {
                throw new Error('An account with this roll number already exists')
            }
            if (profiles.some(p => (p.contact_email || '').toLowerCase() === cleanEmail)) {
                throw new Error('An account with this email already exists')
            }

            const newId = `student-${cleanStudentId.toLowerCase().replace(/[^a-z0-9]/g, '')}`
            const newProfile = {
                id: newId,
                student_id: cleanStudentId,
                name: cleanName,
                contact_email: cleanEmail,
                department: department || 'Environmental Science',
                year: Number(year) || 1,
                eco_points: 10,
                streak: 1,
                role: 'student',
                created_at: new Date().toISOString()
            }
            saveLocalProfiles([newProfile, ...profiles])
            saveLocalCredential(newId, password)

            const localUser = { id: newId, email: cleanEmail, name: cleanName, role: 'student' }
            const localToken = `local-${Date.now()}`
            persistSession(localUser, newProfile, localToken, false)
            return { user: localUser, profile: newProfile, token: localToken }
        } finally {
            setLoading(false)
        }
    }

    async function signIn({ identifier, studentId, password, mode = 'student' }) {
        setLoading(true)
        try {
            const resolvedIdentifier = (identifier ?? studentId ?? '').trim()

            if (isSupabaseConfigured) {
                const { data: matchedProfile, error } = await supabase.rpc('ecovibe_login', {
                    p_identifier: resolvedIdentifier,
                    p_password: password,
                    p_mode: mode
                })
                if (error) throw new Error(error.message || 'Invalid credentials')
                const sbUser = {
                    id: matchedProfile.id,
                    email: matchedProfile.contact_email,
                    name: matchedProfile.name,
                    role: matchedProfile.role || 'student'
                }
                const adminFlag = mode === 'admin' || matchedProfile.role === 'admin'
                const sbToken = `sb-${Date.now()}`
                persistSession(sbUser, matchedProfile, sbToken, adminFlag)
                return { user: sbUser, profile: matchedProfile, token: sbToken }
            }
            const result = await callAuthBackend('/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identifier: resolvedIdentifier,
                    password,
                    mode
                })
            })

            if (result.backendReachable) {
                if (!result.res.ok) {
                    throw new Error(result.data.error || 'Invalid credentials')
                }
                const adminFlag = mode === 'admin' || result.data.profile?.role === 'admin'
                persistSession(result.data.user, result.data.profile, result.data.token, adminFlag)
                return result.data
            }

            // Static/Vercel fallback auth store
            if (!resolvedIdentifier || !password) {
                throw new Error('Please enter both your ID/email and password')
            }
            const profiles = getLocalProfiles()
            const creds = getLocalCredentials()
            const needle = resolvedIdentifier.toLowerCase()

            let matched = profiles.find(p =>
                (p.student_id || '').toLowerCase() === needle ||
                (p.contact_email || '').toLowerCase() === needle
            )
            if (!matched && mode === 'admin' && needle === 'mcet') {
                matched = profiles.find(p => p.id === 'admin-001')
            }
            if (!matched) {
                throw new Error('Invalid credentials')
            }
            if (mode === 'admin' && (matched.role || '').toLowerCase() !== 'admin') {
                throw new Error('This account does not have admin privileges')
            }
            if (creds[matched.id] !== password) {
                throw new Error('Invalid credentials')
            }

            const localUser = {
                id: matched.id,
                email: matched.contact_email,
                name: matched.name,
                role: matched.role
            }
            const adminFlag = mode === 'admin' || matched.role === 'admin'
            const localToken = `local-${Date.now()}`
            persistSession(localUser, matched, localToken, adminFlag)
            return { user: localUser, profile: matched, token: localToken }
        } finally {
            setLoading(false)
        }
    }

    async function resetPassword({ studentId, email, newPassword }) {
        setLoading(true)
        try {
            const cleanId = (studentId || '').trim()
            const cleanEmail = (email || '').trim().toLowerCase()

            if (isSupabaseConfigured) {
                const { data, error } = await supabase.rpc('ecovibe_reset_password', {
                    p_student_id: cleanId,
                    p_email: cleanEmail,
                    p_new_password: newPassword
                })
                if (error) throw new Error(error.message || 'Could not reset password')
                return data
            }

            const result = await callAuthBackend('/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    student_id: cleanId,
                    email: cleanEmail,
                    new_password: newPassword
                })
            })

            if (result.backendReachable) {
                if (!result.res.ok) {
                    throw new Error(result.data.error || 'Could not reset password')
                }
                return result.data
            }

            // Static/Vercel fallback password reset
            if (!cleanId || !cleanEmail || !newPassword) {
                throw new Error('Roll number, registered email, and new password are required')
            }
            if (newPassword.length < 6) {
                throw new Error('New password must be at least 6 characters')
            }
            const profiles = getLocalProfiles()
            const matched = profiles.find(p => (p.student_id || '').toLowerCase() === cleanId.toLowerCase())
            if (!matched) {
                throw new Error('No student account found with that roll number')
            }
            if ((matched.contact_email || '').toLowerCase() !== cleanEmail) {
                throw new Error('Email does not match the registered roll number')
            }
            saveLocalCredential(matched.id, newPassword)
            return { message: 'Password updated. You can now sign in with your new password.' }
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
        resetPassword,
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
