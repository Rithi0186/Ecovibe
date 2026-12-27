import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../components/Toast'
import { supabase } from '../lib/supabaseClient'
import { LogIn, Loader2, Eye, EyeOff, Recycle, Star, Shield, ChevronRight, Users, KeyRound, RefreshCw } from 'lucide-react'

export default function Login() {
    const location = useLocation()
    const [mode, setMode] = useState(location.state?.mode === 'admin' ? 'admin' : 'student')
    const [showReset, setShowReset] = useState(false)
    const [studentId, setStudentId] = useState('')
    const [password, setPassword] = useState('')
    const [resetForm, setResetForm] = useState({ studentId: '', email: '', newPassword: '' })
    const [showPass, setShowPass] = useState(false)
    const [error, setError] = useState('')
    const [successMsg, setSuccessMsg] = useState('')
    const [unverifiedEmail, setUnverifiedEmail] = useState('')
    const [resending, setResending] = useState(false)
    const [loading, setLoading] = useState(false)
    const [recoveryMode, setRecoveryMode] = useState(false)
    const callbackHandledRef = useRef(false)
    const { signIn, completeSupabaseLogin, resendSignupVerification, resetPassword, completePasswordRecovery, user, isAdminAuth } = useAuth()
    const toast = useToast()
    const navigate = useNavigate()

    const rawFrom = location.state?.from?.pathname
    const safeStudentTarget = rawFrom && !rawFrom.startsWith('/admin') && rawFrom !== '/login'
        ? rawFrom
        : '/dashboard'

    const callbackActionsRef = useRef({ completeSupabaseLogin, toast, navigate, mode, safeStudentTarget })
    callbackActionsRef.current = { completeSupabaseLogin, toast, navigate, mode, safeStudentTarget }

    useEffect(() => {
        if (location.state?.mode === 'admin') {
            setMode('admin')
            setShowReset(false)
        }
    }, [location.state?.mode])

    useEffect(() => {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
        const searchParams = new URLSearchParams(window.location.search)
        const urlError = hashParams.get('error_description') || searchParams.get('error_description')
        if (urlError) {
            setError(decodeURIComponent(urlError.replace(/\+/g, ' ')))
            return
        }

        const isRecovery =
            hashParams.get('type') === 'recovery' ||
            searchParams.get('type') === 'recovery'

        if (isRecovery) {
            setRecoveryMode(true)
            setShowReset(true)
            return
        }

        const hasAuthCallback =
            hashParams.has('access_token') ||
            searchParams.has('code') ||
            hashParams.get('type') === 'signup' ||
            searchParams.get('type') === 'signup'
        if (!hasAuthCallback) return

        let active = true

        async function finalizeConfirmedLogin(session) {
            if (!session?.access_token || callbackHandledRef.current) return
            callbackHandledRef.current = true
            setLoading(true)
            const { completeSupabaseLogin: complete, toast: currentToast, navigate: go, mode: currentMode, safeStudentTarget: target } = callbackActionsRef.current
            try {
                const res = await complete(session, currentMode)
                if (!active) return
                const isVerifiedAdmin = (res?.profile?.role || '').toLowerCase() === 'admin'
                currentToast.success('Email verified! Welcome to EcoVibe')
                go(isVerifiedAdmin && currentMode === 'admin' ? '/admin/dashboard' : target, { replace: true })
            } catch (err) {
                if (!active) return
                callbackHandledRef.current = false
                const msg = err?.message || 'Could not complete sign in'
                setError(msg)
                currentToast.error(msg)
            } finally {
                if (active) setLoading(false)
            }
        }

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.access_token) {
                finalizeConfirmedLogin(session)
            }
        })

        supabase.auth.getSession().then(({ data }) => {
            if (data?.session?.access_token) {
                finalizeConfirmedLogin(data.session)
            }
        })

        return () => {
            active = false
            subscription.unsubscribe()
        }
    }, [])

    useEffect(() => {
        if (mode === 'admin' && isAdminAuth) {
            navigate('/admin/dashboard', { replace: true })
        } else if (mode === 'student' && user && !location.state?.mode) {
            navigate(safeStudentTarget, { replace: true })
        }
    }, [user, isAdminAuth, mode, navigate, safeStudentTarget, location.state?.mode])

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')
        setSuccessMsg('')
        setUnverifiedEmail('')

        if (!studentId.trim() || !password) {
            setError(mode === 'admin' ? 'Please enter your Admin ID and password.' : 'Please enter your Roll Number / Email and password.')
            return
        }

        setLoading(true)
        try {
            await signIn({
                identifier: studentId.trim(),
                password,
                mode
            })
            if (mode === 'admin') {
                toast.success('Admin access granted')
                navigate('/admin/dashboard', { replace: true })
            } else {
                toast.success('Welcome back to EcoVibe')
                navigate(safeStudentTarget, { replace: true })
            }
        } catch (err) {
            const msg = err?.message || 'Invalid credentials'
            if (err?.code === 'EMAIL_NOT_CONFIRMED' || err?.code === 'LEGACY_VERIFICATION_SENT') {
                setUnverifiedEmail(err.email || '')
                if (err.code === 'LEGACY_VERIFICATION_SENT') {
                    setSuccessMsg(msg)
                    toast.success('Verification email sent! Please check your inbox.')
                } else {
                    setError(msg)
                    toast.warning(msg)
                }
            } else {
                setError(msg)
                toast.error(msg)
            }
        } finally {
            setLoading(false)
        }
    }

    async function handleResendConfirmation() {
        if (!unverifiedEmail || resending) return
        setResending(true)
        try {
            await resendSignupVerification(unverifiedEmail)
            setSuccessMsg(`Confirmation email resent to ${unverifiedEmail}. Please check your inbox.`)
            toast.success('Confirmation email resent!')
        } catch (err) {
            const msg = err?.message || 'Could not resend confirmation email'
            setError(msg)
            toast.error(msg)
        } finally {
            setResending(false)
        }
    }

    async function handleResetPassword(e) {
        e.preventDefault()
        setError('')
        setSuccessMsg('')

        if (recoveryMode) {
            if (!resetForm.newPassword || resetForm.newPassword.length < 6) {
                setError('New password must be at least 6 characters.')
                return
            }
            setLoading(true)
            try {
                const data = await completePasswordRecovery(resetForm.newPassword)
                const okText = data?.message || 'Password updated. Sign in with your new password.'
                toast.success(okText)
                setSuccessMsg(okText)
                setResetForm({ studentId: '', email: '', newPassword: '' })
                setRecoveryMode(false)
                setShowReset(false)
            } catch (err) {
                const msg = err?.message || 'Password update failed'
                setError(msg)
                toast.error(msg)
            } finally {
                setLoading(false)
            }
            return
        }

        if (!resetForm.studentId.trim() && !resetForm.email.trim()) {
            setError('Please enter your roll number or registered email.')
            return
        }

        setLoading(true)
        try {
            const data = await resetPassword({
                studentId: resetForm.studentId.trim(),
                email: resetForm.email.trim()
            })
            const okText = data?.message || 'Password reset email sent. Check your inbox.'
            toast.success(okText)
            setSuccessMsg(okText)
            setResetForm({ studentId: '', email: '', newPassword: '' })
            setShowReset(false)
        } catch (err) {
            const msg = err?.message || 'Password reset failed'
            setError(msg)
            toast.error(msg)
        } finally {
            setLoading(false)
        }
    }

    const isAdmin = mode === 'admin'

    return (
        <div style={{
            minHeight: '100vh', display: 'flex',
            background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 50%, #f0f9ff 100%)'
        }}>
            {/* Left Panel - Branding */}
            <div style={{
                flex: '1 1 50%', display: 'none', padding: '60px',
                background: 'linear-gradient(135deg, #1b5e20 0%, #2e7d32 40%, #388e3c 100%)',
                position: 'relative', overflow: 'hidden',
                flexDirection: 'column', justifyContent: 'space-between',
            }} className="lg-show">
                <div style={{
                    position: 'absolute', top: '-100px', right: '-100px',
                    width: '400px', height: '400px', borderRadius: '50%',
                    background: 'rgba(255,255,255,0.05)'
                }} />
                <div style={{
                    position: 'absolute', bottom: '-150px', left: '-80px',
                    width: '350px', height: '350px', borderRadius: '50%',
                    background: 'rgba(255,255,255,0.03)'
                }} />

                <div style={{ position: 'relative', zIndex: 1 }}>
                    <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', textDecoration: 'none', marginBottom: '60px' }}>
                        <img
                            src="/favicon.svg"
                            alt="EcoVibe"
                            style={{ width: '44px', height: '44px', borderRadius: '14px', display: 'block' }}
                        />
                        <span style={{ fontSize: '24px', fontWeight: 800, color: 'white', fontFamily: 'Poppins, sans-serif' }}>EcoVibe</span>
                    </Link>

                    <h2 style={{
                        fontSize: '38px', fontWeight: 700, color: 'white',
                        fontFamily: 'Poppins, sans-serif', lineHeight: 1.3, marginBottom: '20px'
                    }}>
                        {isAdmin ? 'Admin Portal' : 'Welcome back to\nyour campus hub'}
                    </h2>
                    <p style={{ fontSize: '16px', color: 'rgba(255,255,255,0.75)', lineHeight: 1.7, maxWidth: '380px' }}>
                        {isAdmin
                            ? 'Manage waste reports, campus drives, and community feed posts.'
                            : 'Sign in to join Eco Drives, swap items on GreenSwap, vote in community polls, and redeem QR rewards.'}
                    </p>
                </div>

                <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {(isAdmin ? [
                            { icon: Shield, text: 'Resolve campus waste & maintenance reports' },
                            { icon: Users, text: 'Moderate social feed' },
                            { icon: Star, text: 'Create & manage Eco Drives' },
                        ] : [
                            { icon: Recycle, text: 'Reuse items on GreenSwap' },
                            { icon: Star, text: 'Earn EcoPoints for campus drives' },
                            { icon: Shield, text: 'Redeem QR rewards & vouchers' },
                        ]).map((item, i) => (
                            <div key={i} style={{
                                display: 'flex', alignItems: 'center', gap: '14px',
                                padding: '14px 18px', background: 'rgba(255,255,255,0.08)',
                                borderRadius: '14px', backdropFilter: 'blur(8px)'
                            }}>
                                <item.icon size={20} color="rgba(255,255,255,0.9)" />
                                <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.85)', fontWeight: 500 }}>
                                    {item.text}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Panel - Form */}
            <div style={{
                flex: '1 1 50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '40px 24px'
            }}>
                <div style={{ width: '100%', maxWidth: '440px' }}>
                    <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', textDecoration: 'none', marginBottom: '20px' }}>
                            <img
                                src="/favicon.svg"
                                alt="EcoVibe"
                                style={{
                                    width: '48px', height: '48px', borderRadius: '16px',
                                    display: 'block', boxShadow: '0 8px 24px rgba(76,175,80,0.3)'
                                }}
                            />
                        </Link>
                        <h1 style={{
                            fontSize: '28px', fontWeight: 700, fontFamily: 'Poppins, sans-serif',
                            color: '#1f2937', marginBottom: '8px'
                        }}>
                            {showReset ? 'Reset Student Password' : isAdmin ? 'Admin Sign In' : 'Sign in to EcoVibe'}
                        </h1>
                        <p style={{ fontSize: '14px', color: '#6b7280' }}>
                            {showReset
                                ? (recoveryMode
                                    ? 'Choose a new password for your verified EcoVibe account'
                                    : 'Enter your roll number or registered email to receive a Supabase password reset link')
                                : isAdmin
                                    ? 'Enter your administrator credentials'
                                    : 'Enter your roll number or campus email and password'}
                        </p>
                    </div>

                    {/* Student / Admin Toggle */}
                    {!showReset && (
                        <div style={{
                            display: 'flex', gap: '4px', padding: '4px',
                            background: '#f3f4f6', borderRadius: '14px', marginBottom: '20px'
                        }}>
                            {[
                                { key: 'student', icon: Users, label: 'Student' },
                                { key: 'admin', icon: Shield, label: 'Admin' },
                            ].map(t => (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => { setMode(t.key); setStudentId(''); setPassword(''); setError(''); setSuccessMsg('') }}
                                    style={{
                                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                        padding: '12px', borderRadius: '12px', fontSize: '14px', fontWeight: 600,
                                        border: 'none', cursor: 'pointer', transition: 'all 0.3s',
                                        background: mode === t.key ? 'white' : 'transparent',
                                        color: mode === t.key ? '#2e7d32' : '#9ca3af',
                                        boxShadow: mode === t.key ? '0 2px 8px rgba(0,0,0,0.08)' : 'none'
                                    }}
                                >
                                    <t.icon size={16} /> {t.label}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Form Card */}
                    <div style={{
                        background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(16px)',
                        border: '1px solid rgba(200,230,201,0.4)',
                        borderRadius: '20px', padding: '32px 28px',
                        boxShadow: '0 8px 40px rgba(0,0,0,0.06)'
                    }}>
                        {error && (
                            <div style={{
                                marginBottom: '18px', padding: '12px 14px', borderRadius: '12px',
                                background: '#fef2f2', border: '1px solid #fecaca',
                                color: '#b91c1c', fontSize: '13px', fontWeight: 500
                            }}>
                                {error}
                            </div>
                        )}

                        {successMsg && (
                            <div style={{
                                marginBottom: '18px', padding: '12px 14px', borderRadius: '12px',
                                background: '#ecfdf5', border: '1px solid #a7f3d0',
                                color: '#065f46', fontSize: '13px', fontWeight: 500
                            }}>
                                {successMsg}
                            </div>
                        )}

                        {unverifiedEmail && (
                            <div style={{ marginBottom: '18px' }}>
                                <button
                                    type="button"
                                    onClick={handleResendConfirmation}
                                    disabled={resending}
                                    style={{
                                        width: '100%', padding: '10px 14px', borderRadius: '10px',
                                        border: '1px solid #a7f3d0', background: '#f0fdf4',
                                        color: '#065f46', fontSize: '13px', fontWeight: 600,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {resending ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <RefreshCw size={15} />}
                                    {resending ? 'Resending...' : `Resend confirmation email to ${unverifiedEmail}`}
                                </button>
                            </div>
                        )}

                        {showReset ? (
                            <form onSubmit={handleResetPassword}>
                                {recoveryMode ? (
                                    <div style={{ marginBottom: '22px' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>
                                            New Password (min 6 characters)
                                        </label>
                                        <input
                                            type="password"
                                            placeholder="Enter a new password"
                                            value={resetForm.newPassword}
                                            onChange={e => setResetForm(p => ({ ...p, newPassword: e.target.value }))}
                                            required
                                            style={{
                                                width: '100%', padding: '13px 16px',
                                                border: '2px solid #e8f5e9', borderRadius: '14px',
                                                fontSize: '15px', fontFamily: 'Poppins, sans-serif',
                                                outline: 'none', background: 'white', boxSizing: 'border-box'
                                            }}
                                        />
                                    </div>
                                ) : (
                                    <>
                                        <div style={{ marginBottom: '16px' }}>
                                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>
                                                Roll Number (optional if email provided)
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="e.g. 727624bea021"
                                                value={resetForm.studentId}
                                                onChange={e => setResetForm(p => ({ ...p, studentId: e.target.value }))}
                                                style={{
                                                    width: '100%', padding: '13px 16px',
                                                    border: '2px solid #e8f5e9', borderRadius: '14px',
                                                    fontSize: '15px', fontFamily: 'Poppins, sans-serif',
                                                    outline: 'none', background: 'white', boxSizing: 'border-box'
                                                }}
                                            />
                                        </div>

                                        <div style={{ marginBottom: '22px' }}>
                                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>
                                                Registered Email
                                            </label>
                                            <input
                                                type="email"
                                                placeholder="you@email.com"
                                                value={resetForm.email}
                                                onChange={e => setResetForm(p => ({ ...p, email: e.target.value }))}
                                                style={{
                                                    width: '100%', padding: '13px 16px',
                                                    border: '2px solid #e8f5e9', borderRadius: '14px',
                                                    fontSize: '15px', fontFamily: 'Poppins, sans-serif',
                                                    outline: 'none', background: 'white', boxSizing: 'border-box'
                                                }}
                                            />
                                        </div>
                                    </>
                                )}

                                <button type="submit" disabled={loading} style={{
                                    width: '100%', padding: '14px 24px',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                                    fontSize: '15px', fontWeight: 700, borderRadius: '14px',
                                    border: 'none', cursor: 'pointer',
                                    background: 'linear-gradient(135deg, #22c55e, #065f46)',
                                    color: 'white', opacity: loading ? 0.7 : 1
                                }}>
                                    {loading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <KeyRound size={18} />}
                                    {loading ? (recoveryMode ? 'Updating...' : 'Sending reset link...') : (recoveryMode ? 'Update Password' : 'Send Reset Link')}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => { setShowReset(false); setRecoveryMode(false); setError('') }}
                                    style={{
                                        width: '100%', marginTop: '10px', padding: '10px',
                                        background: 'transparent', border: 'none', color: '#059669',
                                        fontSize: '13px', fontWeight: 600, cursor: 'pointer'
                                    }}
                                >
                                    Back to Sign In
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={handleSubmit}>
                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{
                                        display: 'block', fontSize: '13px', fontWeight: 600,
                                        color: '#374151', marginBottom: '8px', letterSpacing: '0.3px'
                                    }}>
                                        {isAdmin ? 'Admin ID / Email' : 'Roll Number / Email'}
                                    </label>
                                    <input
                                        type="text"
                                        placeholder={isAdmin ? 'e.g. ADMIN or admin@ecovibe.campus' : 'e.g. ECO2026 or student@ecovibe.campus'}
                                        value={studentId}
                                        onChange={e => setStudentId(e.target.value)}
                                        autoComplete="username"
                                        required
                                        style={{
                                            width: '100%', padding: '13px 16px',
                                            border: '2px solid #e8f5e9', borderRadius: '14px',
                                            fontSize: '15px', fontFamily: 'Poppins, sans-serif',
                                            outline: 'none', transition: 'all 0.2s', background: 'white',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>

                                <div style={{ marginBottom: '12px' }}>
                                    <label style={{
                                        display: 'block', fontSize: '13px', fontWeight: 600,
                                        color: '#374151', marginBottom: '8px', letterSpacing: '0.3px'
                                    }}>Password</label>
                                    <div style={{ position: 'relative' }}>
                                        <input
                                            type={showPass ? 'text' : 'password'}
                                            placeholder="Enter your password"
                                            value={password}
                                            onChange={e => setPassword(e.target.value)}
                                            autoComplete="current-password"
                                            required
                                            style={{
                                                width: '100%', padding: '13px 48px 13px 16px',
                                                border: '2px solid #e8f5e9', borderRadius: '14px',
                                                fontSize: '15px', fontFamily: 'Poppins, sans-serif',
                                                outline: 'none', transition: 'all 0.2s', background: 'white',
                                                boxSizing: 'border-box'
                                            }}
                                        />
                                        <button type="button" onClick={() => setShowPass(!showPass)} style={{
                                            position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
                                            background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af',
                                            display: 'flex', alignItems: 'center', padding: '4px'
                                        }}>
                                            {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                                        </button>
                                    </div>
                                </div>

                                {!isAdmin && (
                                    <div style={{ textAlign: 'right', marginBottom: '20px' }}>
                                        <button
                                            type="button"
                                            onClick={() => { setShowReset(true); setError(''); setSuccessMsg('') }}
                                            style={{
                                                background: 'none', border: 'none', color: '#059669',
                                                fontSize: '12.5px', fontWeight: 600, cursor: 'pointer', padding: 0
                                            }}
                                        >
                                            Forgot password?
                                        </button>
                                    </div>
                                )}

                                <button type="submit" disabled={loading} style={{
                                    width: '100%', padding: '15px 24px', marginTop: isAdmin ? '12px' : 0,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                                    fontSize: '15px', fontWeight: 700, borderRadius: '14px',
                                    border: 'none', cursor: 'pointer',
                                    background: 'linear-gradient(135deg, #22c55e, #065f46)',
                                    color: 'white', boxShadow: '0 4px 16px rgba(5,150,105,0.28)',
                                    opacity: loading ? 0.7 : 1
                                }}>
                                    {loading ? <Loader2 size={19} style={{ animation: 'spin 1s linear infinite' }} /> : isAdmin ? <Shield size={19} /> : <LogIn size={19} />}
                                    {loading ? 'Signing in...' : isAdmin ? 'Sign In as Admin' : 'Sign In'}
                                </button>
                            </form>
                        )}

                        {!isAdmin && !showReset && (
                            <div style={{
                                textAlign: 'center', marginTop: '24px', paddingTop: '20px',
                                borderTop: '1px solid #f0f0f0'
                            }}>
                                <p style={{ fontSize: '14px', color: '#6b7280' }}>
                                    Don't have an account?{' '}
                                    <Link to="/signup" style={{ color: '#059669', fontWeight: 700, textDecoration: 'none' }}>
                                        Sign up <ChevronRight size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />
                                    </Link>
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
                @media (min-width: 1024px) { .lg-show { display: flex !important; } }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </div>
    )
}
