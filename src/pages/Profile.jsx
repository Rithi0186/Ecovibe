import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { db } from '../lib/db'
import { User, Settings, ChevronRight, LogOut } from 'lucide-react'

const card = {
    background: '#ffffff',
    border: '1px solid #e7eee9',
    borderRadius: '22px',
    boxShadow: '0 4px 20px rgba(15, 23, 42, 0.035)'
}

export default function Profile() {
    const { user, profile, updateProfile, signOut } = useAuth()
    const navigate = useNavigate()
    const [stats, setStats] = useState({ challengesDone: 0, drivesJoined: 0, totalPosts: 0, listingsCount: 0, badgeCount: 0 })
    const [isEditing, setIsEditing] = useState(false)
    const [editForm, setEditForm] = useState({ name: '', department: '', year: '' })
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        if (user) loadStats()
        if (profile) setEditForm({ name: profile.name || '', department: profile.department || '', year: profile.year || '' })
    }, [user, profile])

    async function loadStats() {
        try {
            const [completions, drives, posts, listings, badges] = await Promise.all([
                db.query('challenge_completions', { user_id: user.id }).catch(() => []),
                db.query('drive_participation', { user_id: user.id }).catch(() => []),
                db.query('posts', { user_id: user.id }).catch(() => []),
                db.query('marketplace_listings', { user_id: user.id }).catch(() => []),
                db.query('user_badges', { user_id: user.id }).catch(() => [])
            ])
            setStats({
                challengesDone: (completions || []).length,
                drivesJoined: (drives || []).length,
                totalPosts: (posts || []).length,
                listingsCount: (listings || []).length,
                badgeCount: (badges || []).length,
            })
        } catch (err) { console.error(err) }
    }

    async function handleUpdateProfile(e) {
        e.preventDefault()
        setSaving(true)
        try {
            await updateProfile({
                name: editForm.name,
                department: editForm.department,
                year: editForm.year
            })
            setIsEditing(false)
        } catch (err) {
            console.error('Update failed:', err)
        } finally {
            setSaving(false)
        }
    }

    // Eco Health Score calculation (0-100)
    const rawScore = Math.min(98, 45 + (profile?.streak || 0) * 5 + stats.challengesDone * 6 + stats.drivesJoined * 8 + stats.listingsCount * 4)
    const healthLabel = rawScore >= 85 ? 'Excellent' : rawScore >= 65 ? 'Strong' : 'Growing'
    const circumference = 2 * Math.PI * 28
    const strokeOffset = circumference - (rawScore / 100) * circumference

    const statItems = [
        { val: profile?.eco_points || 0, label: 'EcoPoints' },
        { val: profile?.streak || 0, label: 'Day Streak' },
        { val: stats.challengesDone, label: 'Challenges' },
        { val: stats.badgeCount, label: 'Badges' },
    ]

    const activityRows = [
        { label: 'Eco Drives Joined', val: stats.drivesJoined },
        { label: 'GreenSwap Listings', val: stats.listingsCount },
        { label: 'Feed Posts Created', val: stats.totalPosts },
        { label: 'Roll Number', val: profile?.student_id || 'ECO2026' },
        { label: 'Member Since', val: profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' }) : '—' },
    ]

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '660px', margin: '0 auto' }}>
            {/* Top Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h1 style={{ fontSize: '26px', fontWeight: 700 }}>Profile</h1>
                {!isEditing ? (
                    <button
                        onClick={() => setIsEditing(true)}
                        style={{
                            display: 'inline-flex', alignItems: 'center', gap: '6px',
                            background: '#ffffff', border: '1px solid #e7eee9',
                            padding: '8px 14px', borderRadius: '999px', fontSize: '13px', fontWeight: 600,
                            color: '#0f172a', cursor: 'pointer'
                        }}
                    >
                        <Settings size={15} /> Edit Profile
                    </button>
                ) : (
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            onClick={() => setIsEditing(false)}
                            style={{ background: 'white', border: '1px solid #e2e8f0', padding: '8px 14px', borderRadius: '999px', fontSize: '13px', fontWeight: 600, color: '#64748b', cursor: 'pointer' }}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleUpdateProfile}
                            disabled={saving}
                            className="eco-btn"
                            style={{ padding: '8px 18px', fontSize: '13px' }}
                        >
                            {saving ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                )}
            </div>

            {/* Profile Identity Card */}
            <div style={{ ...card, padding: '28px', textAlign: 'center' }}>
                <div style={{
                    width: '88px', height: '88px', margin: '0 auto 14px',
                    background: 'linear-gradient(135deg, #0b7a53, #064e3b)',
                    borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 10px 26px rgba(6, 78, 59, 0.25)',
                    border: '4px solid #ecfdf5',
                    fontSize: '34px', color: 'white', fontWeight: 700, fontFamily: 'Poppins, sans-serif'
                }}>
                    {profile?.name?.charAt(0)?.toUpperCase() || <User size={40} color="white" />}
                </div>

                {isEditing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '340px', margin: '0 auto' }}>
                        <input
                            style={{ padding: '11px 14px', borderRadius: '12px', border: '1.5px solid #dbe5df', textAlign: 'center', fontSize: '15px', fontWeight: 700 }}
                            placeholder="Your Name"
                            value={editForm.name}
                            onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                        />
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                                style={{ flex: 1, padding: '10px', borderRadius: '12px', border: '1.5px solid #dbe5df', textAlign: 'center', fontSize: '13px' }}
                                placeholder="Department"
                                value={editForm.department}
                                onChange={e => setEditForm({ ...editForm, department: e.target.value })}
                            />
                            <select
                                style={{ flex: 0.6, padding: '10px', borderRadius: '12px', border: '1.5px solid #dbe5df', textAlign: 'center', fontSize: '13px' }}
                                value={editForm.year}
                                onChange={e => setEditForm({ ...editForm, year: e.target.value })}
                            >
                                <option value="">Year</option>
                                <option value="1">1st</option>
                                <option value="2">2nd</option>
                                <option value="3">3rd</option>
                                <option value="4">4th</option>
                            </select>
                        </div>
                    </div>
                ) : (
                    <>
                        <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a' }}>{profile?.name}</h2>
                        <p style={{ color: '#64748b', fontSize: '13px', marginTop: '2px' }}>{profile?.contact_email}</p>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '14px', flexWrap: 'wrap' }}>
                            <span style={{ padding: '5px 14px', background: '#ecfdf5', color: '#065f46', borderRadius: '999px', fontSize: '12px', fontWeight: 600, border: '1px solid #bbf7d0' }}>
                                {profile?.department || 'Sustainability'}
                            </span>
                            <span style={{ padding: '5px 14px', background: '#f1f5f9', color: '#334155', borderRadius: '999px', fontSize: '12px', fontWeight: 600 }}>
                                {profile?.year ? `Year ${profile.year}` : 'Student'}
                            </span>
                        </div>
                    </>
                )}

                {/* Signature Fintech "Eco Health Score" Dark Emerald Banner */}
                <div style={{
                    marginTop: '22px',
                    borderRadius: '20px',
                    padding: '20px 22px',
                    background: 'linear-gradient(135deg, #0b7a53 0%, #064e3b 100%)',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '14px',
                    textAlign: 'left',
                    boxShadow: '0 14px 30px rgba(6, 78, 59, 0.2)'
                }}>
                    <div>
                        <p style={{ fontSize: '12px', color: '#a7f3d0', fontWeight: 600 }}>Your Campus Eco Health</p>
                        <p style={{ fontSize: '22px', fontWeight: 700, color: 'white', marginTop: '2px', fontFamily: 'Poppins, sans-serif' }}>
                            {healthLabel} ↗
                        </p>
                        <p style={{ fontSize: '12px', color: '#d1fae5', marginTop: '2px', opacity: 0.9 }}>
                            Keep going! You're making real campus impact.
                        </p>
                    </div>

                    <div style={{ position: 'relative', width: '72px', height: '72px', flexShrink: 0 }}>
                        <svg width="72" height="72" style={{ transform: 'rotate(-90deg)' }}>
                            <circle cx="36" cy="36" r="28" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="6" />
                            <circle
                                cx="36" cy="36" r="28" fill="none" stroke="#ffffff" strokeWidth="6"
                                strokeLinecap="round"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeOffset}
                            />
                        </svg>
                        <div style={{
                            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '15px', fontWeight: 700, color: 'white', fontFamily: 'Poppins, sans-serif'
                        }}>
                            {rawScore}%
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }} className="profile-stats-grid">
                {statItems.map((s, i) => (
                    <div key={i} className="glass-card" style={{ ...card, padding: '18px 12px', textAlign: 'center' }}>
                        <p style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'Poppins, sans-serif', color: '#065f46' }}>{s.val}</p>
                        <p style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500, marginTop: '4px' }}>{s.label}</p>
                    </div>
                ))}
            </div>

            {/* Grouped Records List */}
            <div style={{ ...card, overflow: 'hidden' }}>
                {activityRows.map((row, i) => (
                    <div key={i} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '15px 20px',
                        borderBottom: i < activityRows.length - 1 ? '1px solid #f1f5f3' : 'none'
                    }}>
                        <span style={{ fontSize: '14px', fontWeight: 500, color: '#334155' }}>{row.label}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: 600, color: '#0f172a', fontSize: '14px' }}>{row.val}</span>
                            <ChevronRight size={15} color="#94a3b8" />
                        </div>
                    </div>
                ))}
            </div>

            {/* Soft Pill Log Out Button */}
            <button
                type="button"
                onClick={async () => {
                    await signOut()
                    navigate('/login', { replace: true })
                }}
                style={{
                    width: '100%', padding: '14px', borderRadius: '999px',
                    background: '#ecfdf5', border: '1px solid #bbf7d0',
                    color: '#065f46', fontSize: '14px', fontWeight: 700,
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                }}
            >
                <LogOut size={16} /> Sign Out
            </button>

            <style>{`
                @media (max-width: 640px) {
                    .profile-stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
                }
            `}</style>
        </div>
    )
}
