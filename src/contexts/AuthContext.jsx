import { createContext, useContext, useEffect, useState } from 'react'
import { db } from '../lib/db'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext({})

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)

const RAW_API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')
const API_BASE = import.meta.env.DEV
    ? '/api'
    : (RAW_API_URL ? (RAW_API_URL.endsWith('/api') ? RAW_API_URL : `${RAW_API_URL}/api`) : '/api')
const SHOULD_CALL_API = import.meta.env.DEV || Boolean(RAW_API_URL)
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

async function callAuthBackend(path, options = {}) {
    if (!SHOULD_CALL_API) {
        return { backendReachable: false }
    }
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 12000)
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
    const [loading, setLoading] = useState(true)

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

        async function hydrateFromSession(session) {
            if (!session?.access_token) {
                if (isMounted) {
                    persistSession(null, null, null, false)
                }
                return
            }

            const result = await callAuthBackend('/auth/me', {
                headers: {
                    Authorization: `Bearer ${session.access_token}`
                }
            })

            if (!isMounted) return

            if (!result.backendReachable) {
                // Keep stored session only if token has not expired locally
                const expiresAtMs = (session.expires_at || 0) * 1000
                if (expiresAtMs && Date.now() >= expiresAtMs) {
                    supabase.auth.signOut().catch(() => {})
                    persistSession(null, null, null, false)
                }
                return
            }

            if (result.res.status === 401) {
                supabase.auth.signOut().catch(() => {})
                persistSession(null, null, null, false)
                return
            }

            if (result.res.status === 404) {
                // Profile may still be awaiting /signup or /login callback completion
                return
            }

            if (result.res.ok && result.data) {
                const resolvedProfile = result.data
                const resolvedUser = {
                    id: resolvedProfile.id,
                    email: resolvedProfile.contact_email,
                    name: resolvedProfile.name,
                    role: resolvedProfile.role || 'student'
                }
                const verifiedAdmin = (resolvedProfile.role || '').toLowerCase() === 'admin'
                persistSession(resolvedUser, resolvedProfile, session.access_token, verifiedAdmin)
            }
        }

        async function initSession() {
            try {
                const { data, error } = await supabase.auth.getSession()
                if (error) {
                    if (isMounted) persistSession(null, null, null, false)
                    return
                }
                await hydrateFromSession(data?.session || null)
            } finally {
                if (isMounted) setLoading(false)
            }
        }

        initSession()

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (!isMounted) return
            if (event === 'SIGNED_OUT') {
                persistSession(null, null, null, false)
                return
            }
            if (event === 'TOKEN_REFRESHED' && session?.access_token) {
                hydrateFromSession(session)
            }
        })

        return () => {
            isMounted = false
            subscription.unsubscribe()
        }
    }, [])

    function mapSupabaseSignupError(err) {
        const msg = err?.message || ''
        const code = err?.code || ''
        if (err?.name === 'AuthRetryableFetchError' || /failed to fetch|networkerror|network request failed/i.test(msg)) {
            return new Error('Network error while contacting authentication service. Please check your connection and try again.')
        }
        if (code === 'email_address_invalid' || /invalid.*email|unable to validate email/i.test(msg)) {
            return new Error('Please enter a valid email address.')
        }
        if (code === 'weak_password' || /weak.*password|password.*should|at least \d+ characters/i.test(msg)) {
            return new Error(msg || 'Password is too weak. Please choose a stronger password.')
        }
        if (code === 'user_already_exists' || /already registered|already exists/i.test(msg)) {
            return new Error('An account with this email already exists.')
        }
        return new Error(msg || 'Could not create account')
    }

    async function syncSupabaseProfileToBackend(session, profileFields = {}) {
        const accessToken = session?.access_token
        if (!accessToken) {
            throw new Error('Missing verified authentication session')
        }

        const metadata = session?.user?.user_metadata || {}
        const result = await callAuthBackend('/auth/supabase-profile', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${accessToken}`
            },
            body: JSON.stringify({
                student_id: profileFields.studentId ?? metadata.student_id ?? '',
                name: profileFields.name ?? metadata.name ?? '',
                department: profileFields.department ?? metadata.department ?? 'Environmental Science',
                year: Number(profileFields.year ?? metadata.year) || 1
            })
        })

        if (!result.backendReachable) {
            throw new Error('Could not reach EcoVibe backend server to create your profile.')
        }
        if (!result.res.ok) {
            throw new Error(result.data?.error || 'Could not create EcoVibe profile')
        }

        persistSession(result.data.user, result.data.profile, accessToken, false)
        return { status: 'authenticated', ...result.data }
    }

    async function completeSupabaseSignup(session, profileFields = {}) {
        setLoading(true)
        try {
            return await syncSupabaseProfileToBackend(session, profileFields)
        } finally {
            setLoading(false)
        }
    }

    async function resendSignupVerification(email) {
        const cleanEmail = (email || '').trim().toLowerCase()
        if (!cleanEmail) {
            throw new Error('Email address is required to resend verification.')
        }
        const redirectPath = typeof window !== 'undefined' && window.location.pathname === '/login'
            ? '/login'
            : '/signup'
        const emailRedirectTo = typeof window !== 'undefined'
            ? `${window.location.origin}${redirectPath}`
            : undefined

        let data, error
        try {
            ({ data, error } = await supabase.auth.resend({
                type: 'signup',
                email: cleanEmail,
                options: { emailRedirectTo }
            }))
        } catch (err) {
            throw mapSupabaseSignupError(err)
        }
        if (error) {
            throw mapSupabaseSignupError(error)
        }
        return data
    }

    async function signUp({ studentId, email, name, department, year, password }) {
        setLoading(true)
        try {
            const cleanStudentId = (studentId || '').trim()
            const cleanEmail = (email || '').trim().toLowerCase()
            const cleanName = (name || '').trim()

            if (!cleanStudentId || !cleanName || !cleanEmail || !password) {
                throw new Error('Roll number, name, email, and password are required')
            }

            // Pre-check roll number availability in MySQL so we avoid creating orphaned auth users
            const availability = await callAuthBackend(
                `/auth/check-student-id?student_id=${encodeURIComponent(cleanStudentId)}`
            )
            if (availability.backendReachable && availability.res.ok && availability.data?.available === false) {
                throw new Error('An account with this roll number already exists')
            }

            const emailRedirectTo = typeof window !== 'undefined'
                ? `${window.location.origin}/signup`
                : undefined

            let data, error
            try {
                ({ data, error } = await supabase.auth.signUp({
                    email: cleanEmail,
                    password,
                    options: {
                        emailRedirectTo,
                        data: {
                            student_id: cleanStudentId,
                            name: cleanName,
                            department: department || 'Environmental Science',
                            year: Number(year) || 1
                        }
                    }
                }))
            } catch (err) {
                throw mapSupabaseSignupError(err)
            }

            if (error) {
                throw mapSupabaseSignupError(error)
            }

            // Supabase returns an empty identities array when email already exists and confirmation is enabled
            if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
                throw new Error('An account with this email already exists.')
            }

            if (data?.session?.access_token) {
                return await syncSupabaseProfileToBackend(data.session, {
                    studentId: cleanStudentId,
                    name: cleanName,
                    department: department || 'Environmental Science',
                    year: Number(year) || 1
                })
            }

            return {
                status: 'verification_pending',
                email: cleanEmail,
                user: data?.user || null
            }
        } finally {
            setLoading(false)
        }
    }

    function mapSupabaseLoginError(err, email) {
        const msg = err?.message || ''
        const code = err?.code || ''
        if (err?.name === 'AuthRetryableFetchError' || /failed to fetch|networkerror|network request failed/i.test(msg)) {
            return new Error('Network error while contacting authentication service. Please check your connection and try again.')
        }
        if (code === 'email_not_confirmed' || /email not confirmed/i.test(msg)) {
            const unconfirmedErr = new Error('Please verify your email address before signing in. Check your inbox for the confirmation link.')
            unconfirmedErr.code = 'EMAIL_NOT_CONFIRMED'
            unconfirmedErr.email = email
            return unconfirmedErr
        }
        if (code === 'invalid_credentials' || /invalid login credentials/i.test(msg)) {
            return new Error('Invalid credentials')
        }
        if (/jwt expired|session.*expired|refresh token/i.test(msg)) {
            return new Error('Your session has expired. Please sign in again.')
        }
        return new Error(msg || 'Invalid credentials')
    }

    async function completeSupabaseLogin(session, mode = 'student') {
        const accessToken = session?.access_token
        if (!accessToken) {
            throw new Error('Your session has expired. Please sign in again.')
        }
        const result = await callAuthBackend('/auth/supabase-login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${accessToken}`
            },
            body: JSON.stringify({ mode })
        })

        if (!result.backendReachable) {
            throw new Error('Could not reach EcoVibe backend server to verify your account.')
        }
        if (!result.res.ok) {
            if (result.res.status === 401 || result.res.status === 403 || result.res.status === 404) {
                await supabase.auth.signOut().catch(() => {})
                persistSession(null, null, null, false)
            }
            throw new Error(result.data?.error || 'Could not verify EcoVibe account')
        }

        const verifiedAdmin = (result.data.profile?.role || '').toLowerCase() === 'admin'
        persistSession(result.data.user, result.data.profile, accessToken, verifiedAdmin)
        return { user: result.data.user, profile: result.data.profile, token: accessToken }
    }

    async function signIn({ identifier, studentId, password, mode = 'student' }) {
        setLoading(true)
        try {
            const resolvedIdentifier = (identifier ?? studentId ?? '').trim()
            if (!resolvedIdentifier || !password) {
                throw new Error('Please enter both your ID/email and password')
            }

            // Resolve roll number / admin ID to registered email without exposing passwords
            let targetEmail = resolvedIdentifier.toLowerCase()
            if (!resolvedIdentifier.includes('@')) {
                const resolved = await callAuthBackend('/auth/resolve-identifier', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ identifier: resolvedIdentifier, mode })
                })
                if (!resolved.backendReachable) {
                    throw new Error('Could not reach EcoVibe backend server to resolve your ID.')
                }
                if (!resolved.res.ok || !resolved.data?.email) {
                    throw new Error(resolved.data?.error || 'Invalid credentials')
                }
                targetEmail = resolved.data.email.trim().toLowerCase()
            }

            let data, error
            try {
                ({ data, error } = await supabase.auth.signInWithPassword({
                    email: targetEmail,
                    password
                }))
            } catch (err) {
                throw mapSupabaseLoginError(err, targetEmail)
            }

            if (error) {
                const mapped = mapSupabaseLoginError(error, targetEmail)
                const isInvalidCreds = error.code === 'invalid_credentials' || /invalid login credentials/i.test(error.message || '')
                if (!isInvalidCreds) {
                    throw mapped
                }

                // Check if this is an unlinked legacy MySQL account whose existing password matches
                const legacy = await callAuthBackend('/auth/legacy-verify', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ identifier: resolvedIdentifier, password, mode })
                })

                if (!legacy.backendReachable || !legacy.res.ok || !legacy.data?.eligible) {
                    if (legacy.backendReachable && legacy.res.status === 403) {
                        throw new Error(legacy.data?.error || 'This account does not have admin privileges')
                    }
                    throw mapped
                }

                if (legacy.data.is_placeholder_email) {
                    throw new Error(`Legacy account (${legacy.data.email}) must be created and confirmed in Supabase Auth first.`)
                }

                // Verified legacy account with a real email: initiate verified Supabase migration keeping same password & MySQL profile
                const emailRedirectTo = typeof window !== 'undefined'
                    ? `${window.location.origin}/login`
                    : undefined

                let signUpData, signUpError
                try {
                    ({ data: signUpData, error: signUpError } = await supabase.auth.signUp({
                        email: legacy.data.email,
                        password,
                        options: {
                            emailRedirectTo,
                            data: {
                                student_id: legacy.data.student_id,
                                name: legacy.data.name,
                                department: legacy.data.department || 'Environmental Science',
                                year: Number(legacy.data.year) || 1,
                                legacy_link: true
                            }
                        }
                    }))
                } catch (err) {
                    throw mapSupabaseLoginError(err, legacy.data.email)
                }

                if (signUpError) {
                    throw mapSupabaseLoginError(signUpError, legacy.data.email)
                }

                if (signUpData?.session?.access_token) {
                    return await completeSupabaseLogin(signUpData.session, mode)
                }

                const verifyErr = new Error(
                    `We found your existing EcoVibe account and sent a one-time verification link to ${legacy.data.email}. Confirm your email to activate Supabase sign-in.`
                )
                verifyErr.code = 'LEGACY_VERIFICATION_SENT'
                verifyErr.email = legacy.data.email
                throw verifyErr
            }

            if (!data?.session?.access_token) {
                throw new Error('Your session has expired. Please sign in again.')
            }

            return await completeSupabaseLogin(data.session, mode)
        } finally {
            setLoading(false)
        }
    }

    async function resetPassword({ studentId, email }) {
        setLoading(true)
        try {
            const cleanId = (studentId || '').trim()
            const cleanEmail = (email || '').trim().toLowerCase()
            let targetEmail = cleanEmail

            if (!targetEmail && cleanId) {
                const resolved = await callAuthBackend('/auth/resolve-identifier', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ identifier: cleanId, mode: 'student' })
                })
                if (!resolved.backendReachable) {
                    throw new Error('Could not reach EcoVibe backend server to look up your registered email.')
                }
                if (!resolved.res.ok || !resolved.data?.email) {
                    throw new Error('No student account found with that roll number')
                }
                targetEmail = resolved.data.email.trim().toLowerCase()
            }

            if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
                throw new Error('Please enter a valid registered email address.')
            }
            if (targetEmail.endsWith('.campus')) {
                throw new Error('Placeholder .campus accounts cannot receive password reset emails.')
            }

            const redirectTo = typeof window !== 'undefined'
                ? `${window.location.origin}/login?type=recovery`
                : undefined

            const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, { redirectTo })
            if (error) {
                throw mapSupabaseLoginError(error, targetEmail)
            }
            return { message: `Password reset email sent to ${targetEmail}. Check your inbox to set a new password.` }
        } finally {
            setLoading(false)
        }
    }

    async function completePasswordRecovery(newPassword) {
        setLoading(true)
        try {
            if (!newPassword || newPassword.length < 6) {
                throw new Error('New password must be at least 6 characters')
            }
            const { error } = await supabase.auth.updateUser({ password: newPassword })
            if (error) {
                throw mapSupabaseLoginError(error, '')
            }
            await supabase.auth.signOut().catch(() => {})
            persistSession(null, null, null, false)
            return { message: 'Password updated! Please sign in with your new password.' }
        } finally {
            setLoading(false)
        }
    }

    async function signOut() {
        await supabase.auth.signOut().catch(() => {})
        persistSession(null, null, null, false)
    }

    function setAdminAuth(val) {
        const verifiedAdmin = Boolean(val) && (profile?.role || '').toLowerCase() === 'admin'
        setIsAdminAuth(verifiedAdmin)
        localStorage.setItem(STORAGE_KEY_ADMIN, verifiedAdmin ? 'true' : 'false')
    }

    async function adminLogout() {
        await supabase.auth.signOut().catch(() => {})
        persistSession(null, null, null, false)
    }

    async function updateProfile(updates) {
        if (!user) return
        const safeUpdates = { ...(updates || {}) }
        delete safeUpdates.role
        const updated = { ...profile, ...safeUpdates }
        setProfile(updated)
        localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(updated))

        try {
            await db.update('profiles', user.id, safeUpdates)
        } catch (err) {
            if (err?.status === 401 || err?.status === 403) {
                throw err
            }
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
        completeSupabaseSignup,
        completeSupabaseLogin,
        resendSignupVerification,
        signIn,
        resetPassword,
        completePasswordRecovery,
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
