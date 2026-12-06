import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
    LayoutDashboard, Recycle, Users, Trophy, Gift, User,
    Trash2, Globe, ShieldCheck
} from 'lucide-react'

const NAV_ITEMS = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
    { to: '/greenswap', icon: Recycle, label: 'GreenSwap' },
    { to: '/eco-drives', icon: Globe, label: 'Eco Drives' },
    { to: '/challenges', icon: Trophy, label: 'Challenges' },
    { to: '/rewards', icon: Gift, label: 'Rewards' },
    { to: '/feed', icon: Users, label: 'Community' },
    { to: '/complaints', icon: Trash2, label: 'Complaints' },
    { to: '/profile', icon: User, label: 'Profile' },
]

export default function Sidebar() {
    const { profile } = useAuth()
    const navigate = useNavigate()

    return (
        <>
            <aside style={{
                position: 'fixed', top: '66px', left: 0, bottom: 0, width: '248px',
                background: '#ffffff',
                borderRight: '1px solid #e7eee9',
                padding: '20px 14px', overflowY: 'auto',
                display: 'none', flexDirection: 'column', gap: '6px', zIndex: 40
            }} className="sidebar-desktop">
                <div style={{
                    fontSize: '10px', fontWeight: 600, letterSpacing: '1px',
                    color: '#94a3b8', textTransform: 'uppercase',
                    padding: '4px 14px 8px'
                }}>
                    Menu
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                    {NAV_ITEMS.map(item => (
                        <NavLink key={item.to} to={item.to} style={({ isActive }) => ({
                            display: 'flex', alignItems: 'center', gap: '12px',
                            padding: '10px 14px', borderRadius: '12px',
                            fontSize: '13.5px', fontWeight: isActive ? 600 : 500,
                            color: isActive ? '#ffffff' : '#475569',
                            background: isActive ? '#065f46' : 'transparent',
                            textDecoration: 'none', transition: 'all 0.18s'
                        })}>
                            {({ isActive }) => (
                                <>
                                    <item.icon size={17} strokeWidth={1.85} color={isActive ? '#ffffff' : '#64748b'} />
                                    <span>{item.label}</span>
                                </>
                            )}
                        </NavLink>
                    ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #edf2ee' }}>
                    <div
                        onClick={() => navigate('/rewards')}
                        style={{
                            padding: '16px', borderRadius: '16px', cursor: 'pointer',
                            background: 'linear-gradient(135deg, #0b7a53 0%, #064e3b 100%)',
                            color: 'white'
                        }}
                    >
                        <p style={{ fontSize: '11px', fontWeight: 500, color: '#a7f3d0' }}>EcoPoints Balance</p>
                        <p style={{ fontSize: '24px', fontWeight: 700, color: 'white', marginTop: '2px', fontFamily: 'Poppins, sans-serif' }}>
                            {profile?.eco_points || 0} <span style={{ fontSize: '12px', fontWeight: 500, color: '#6ee7b7' }}>pts</span>
                        </p>
                        <p style={{ fontSize: '11px', color: '#d1fae5', marginTop: '4px' }}>Redeem QR passes →</p>
                    </div>

                    <NavLink to="/admin/dashboard" style={{
                        display: 'flex', alignItems: 'center', gap: '10px',
                        padding: '9px 14px', borderRadius: '12px', fontSize: '13px', fontWeight: 500,
                        color: '#475569', textDecoration: 'none',
                        border: '1px solid #e7eee9', background: '#f8faf9'
                    }}>
                        <ShieldCheck size={16} strokeWidth={1.8} color="#64748b" />
                        <span>Admin Portal</span>
                    </NavLink>
                </div>
            </aside>

            <nav style={{
                position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50,
                background: 'rgba(255, 255, 255, 0.97)', backdropFilter: 'blur(16px)',
                borderTop: '1px solid #e7eee9',
                display: 'flex', justifyContent: 'flex-start', gap: '4px',
                padding: '6px 10px max(8px, env(safe-area-inset-bottom))',
                overflowX: 'auto', scrollbarWidth: 'none'
            }} className="mobile-nav">
                {NAV_ITEMS.map(item => (
                    <NavLink key={item.to} to={item.to} style={({ isActive }) => ({
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px',
                        padding: '6px 10px', borderRadius: '10px', minWidth: '64px', flexShrink: 0,
                        fontSize: '10px', fontWeight: isActive ? 600 : 500,
                        color: isActive ? '#065f46' : '#64748b',
                        background: isActive ? '#ecfdf5' : 'transparent',
                        textDecoration: 'none'
                    })}>
                        <item.icon size={17} strokeWidth={1.85} />
                        {item.label}
                    </NavLink>
                ))}
            </nav>

            <style>{`
                @media (min-width: 1024px) {
                    .sidebar-desktop { display: flex !important; }
                    .mobile-nav { display: none !important; }
                }
                @media (max-width: 1023px) {
                    .sidebar-desktop { display: none !important; }
                    .mobile-nav { display: flex !important; }
                }
            `}</style>
        </>
    )
}
