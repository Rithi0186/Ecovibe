import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'

export default function Navbar() {
    const { profile, signOut } = useAuth()
    const navigate = useNavigate()

    async function handleSignOut() {
        try {
            await signOut()
            navigate('/login', { replace: true })
        } catch (err) {
            console.error(err)
        }
    }

    return (
        <nav className="eco-navbar" style={{
            position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50, height: '66px',
            background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(16px)',
            borderBottom: '1px solid #e7eee9',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '0 24px', gap: '8px'
        }}>
            <div
                onClick={() => navigate('/dashboard')}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', flexShrink: 0 }}
            >
                <img
                    src="/favicon.svg"
                    alt="EcoVibe"
                    style={{ width: '34px', height: '34px', borderRadius: '10px', display: 'block' }}
                />
                <span style={{
                    fontSize: '19px', fontWeight: 700, fontFamily: 'Poppins, sans-serif',
                    color: '#0f172a', letterSpacing: '-0.02em'
                }}>EcoVibe</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                {profile && (
                    <>
                        <button
                            type="button"
                            onClick={() => navigate('/rewards')}
                            style={{
                                background: '#ecfdf5', padding: '6px 12px',
                                borderRadius: '999px', fontSize: '12.5px', fontWeight: 600, color: '#065f46',
                                border: '1px solid #bbf7d0', cursor: 'pointer', fontFamily: 'Poppins, sans-serif',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {profile.eco_points || 0} pts
                        </button>
                        <div
                            onClick={() => navigate('/profile')}
                            className="nav-profile-chip"
                            style={{
                                display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer',
                                padding: '4px 10px 4px 4px', borderRadius: '999px',
                                border: '1px solid #e7eee9', background: '#f8faf9'
                            }}
                        >
                            <div style={{
                                width: '30px', height: '30px', borderRadius: '50%',
                                background: '#065f46',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: 'white', fontWeight: 600, fontSize: '13px', fontFamily: 'Poppins, sans-serif'
                            }}>
                                {profile.name?.charAt(0)?.toUpperCase()}
                            </div>
                            <span className="mobile-hide" style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {profile.name}
                            </span>
                        </div>
                        <button onClick={handleSignOut} style={{
                            background: '#f8faf9', border: '1px solid #e7eee9', cursor: 'pointer',
                            color: '#64748b', display: 'flex', alignItems: 'center', padding: '8px',
                            borderRadius: '999px'
                        }} title="Sign Out">
                            <LogOut size={15} />
                        </button>
                    </>
                )}
            </div>
            <style>{`
                @media (max-width: 640px) {
                    .eco-navbar { padding: 0 14px !important; }
                    .nav-profile-chip { padding: 3px !important; }
                }
            `}</style>
        </nav>
    )
}
