import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ArrowRight } from 'lucide-react'

const STEPS = [
    { num: '01', title: 'Swap', desc: 'Trade books, stationery & crafts on GreenSwap' },
    { num: '02', title: 'Act', desc: 'Complete eco-challenges and join campus drives' },
    { num: '03', title: 'Earn', desc: 'Gain EcoPoints for verified positive actions' },
    { num: '04', title: 'Redeem', desc: 'Get instant QR vouchers for cafeteria & stationery' },
]

const FEATURES = [
    { title: 'GreenSwap Marketplace', desc: 'Exchange textbooks, gadgets & upcycled crafts with fellow students. Edit or manage your listings anytime.' },
    { title: 'Live QR Eco Drives', desc: 'Scan campus event QR codes directly with your camera to check in and earn instant EcoPoints.' },
    { title: 'Digital QR Rewards', desc: 'Turn EcoPoints into scannable digital vouchers for campus cafés, canteens, and stationery stores.' },
    { title: 'Community & Reports', desc: 'Share sustainability wins with photos on the Social Feed or report campus waste & maintenance issues.' },
]

export default function Landing() {
    const { user } = useAuth()

    return (
        <div style={{ minHeight: '100vh', background: '#f6faf7', fontFamily: 'Poppins, sans-serif' }}>
            {/* Navbar */}
            <nav style={{
                position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
                background: 'rgba(255,255,255,0.94)', backdropFilter: 'blur(16px)',
                borderBottom: '1px solid #e7eee9'
            }}>
                <div style={{
                    maxWidth: '1160px', margin: '0 auto', padding: '0 24px',
                    height: '66px', display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img
                            src="/favicon.svg"
                            alt="EcoVibe"
                            style={{ width: '34px', height: '34px', borderRadius: '10px', display: 'block' }}
                        />
                        <span style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>EcoVibe</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {user ? (
                            <Link to="/dashboard" className="eco-btn" style={{ fontSize: '13.5px', padding: '10px 20px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                Open Workspace <ArrowRight size={15} />
                            </Link>
                        ) : (
                            <>
                                <Link to="/login" style={{ fontSize: '14px', fontWeight: 600, color: '#065f46', padding: '10px 16px', textDecoration: 'none' }}>
                                    Login
                                </Link>
                                <Link to="/signup" className="eco-btn" style={{ fontSize: '14px', padding: '10px 20px' }}>
                                    Get Started
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </nav>

            {/* Hero */}
            <section style={{
                paddingTop: '124px', paddingBottom: '76px', paddingLeft: '24px', paddingRight: '24px',
                background: 'linear-gradient(160deg, #064e3b 0%, #022c22 100%)',
                color: 'white'
            }}>
                <div style={{ maxWidth: '860px', margin: '0 auto', textAlign: 'center' }}>
                    <span style={{
                        display: 'inline-block',
                        background: 'rgba(52, 211, 153, 0.14)', border: '1px solid rgba(52, 211, 153, 0.3)',
                        color: '#6ee7b7', fontSize: '12px', fontWeight: 600, padding: '6px 16px',
                        borderRadius: '999px', marginBottom: '24px'
                    }}>
                        Campus Sustainability Platform
                    </span>

                    <h1 style={{
                        fontSize: 'clamp(36px, 6vw, 60px)', fontWeight: 700,
                        lineHeight: 1.12, marginBottom: '20px', color: 'white'
                    }}>
                        Swap. Participate.
                        <br />
                        <span style={{ color: '#34d399' }}>Earn Campus Rewards.</span>
                    </h1>

                    <p style={{
                        fontSize: '16px', color: '#cbd5e1', maxWidth: '560px',
                        margin: '0 auto 34px', lineHeight: 1.7
                    }}>
                        Trade pre-loved goods on GreenSwap, check in to campus Eco Drives via QR, report issues, and redeem digital cafeteria & stationery vouchers.
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
                        <Link to="/dashboard" style={{
                            fontSize: '15px', padding: '14px 28px', borderRadius: '999px',
                            background: '#34d399', color: '#022c22', fontWeight: 700, textDecoration: 'none',
                            display: 'inline-flex', alignItems: 'center', gap: '8px'
                        }}>
                            Launch Dashboard <ArrowRight size={17} />
                        </Link>
                        <a href="#how-it-works" style={{
                            padding: '14px 28px', borderRadius: '999px',
                            border: '1px solid rgba(255,255,255,0.25)', color: 'white',
                            fontWeight: 600, fontSize: '15px', textDecoration: 'none'
                        }}>
                            Explore Features
                        </a>
                    </div>

                    <div style={{
                        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                        gap: '16px', maxWidth: '640px', margin: '52px auto 0'
                    }}>
                        {[
                            { val: '2,500+', label: 'Active Students' },
                            { val: '450+', label: 'Challenges Completed' },
                            { val: '1,200+', label: 'GreenSwap Trades' },
                        ].map(s => (
                            <div key={s.label} style={{
                                background: 'rgba(255,255,255,0.07)',
                                border: '1px solid rgba(255,255,255,0.12)',
                                borderRadius: '16px', padding: '18px', textAlign: 'center'
                            }}>
                                <p style={{ fontSize: '24px', fontWeight: 700, color: '#34d399' }}>{s.val}</p>
                                <p style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '4px' }}>{s.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* How it Works */}
            <section id="how-it-works" style={{ padding: '72px 24px' }}>
                <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
                    <div style={{ textAlign: 'center', marginBottom: '44px' }}>
                        <h2 style={{ fontSize: 'clamp(26px, 4vw, 34px)', fontWeight: 700 }}>How EcoVibe Works</h2>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '20px' }}>
                        {STEPS.map((step) => (
                            <div key={step.num} className="glass-card" style={{ padding: '26px 22px' }}>
                                <span style={{ fontSize: '12px', fontWeight: 700, color: '#059669' }}>{step.num}</span>
                                <h3 style={{ fontWeight: 700, fontSize: '18px', marginTop: '6px', marginBottom: '8px' }}>{step.title}</h3>
                                <p style={{ fontSize: '13.5px', color: '#64748b' }}>{step.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Features */}
            <section style={{ padding: '12px 24px 76px' }}>
                <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
                    <div style={{ textAlign: 'center', marginBottom: '44px' }}>
                        <h2 style={{ fontSize: 'clamp(26px, 4vw, 34px)', fontWeight: 700 }}>Built for Everyday Campus Action</h2>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
                        {FEATURES.map((f, i) => (
                            <div key={i} className="glass-card" style={{ padding: '28px' }}>
                                <h3 style={{ fontWeight: 700, fontSize: '18px', marginBottom: '8px', color: '#065f46' }}>{f.title}</h3>
                                <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.6 }}>{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <footer style={{ padding: '28px 24px', borderTop: '1px solid #e7eee9', textAlign: 'center', background: 'white' }}>
                <p style={{ fontSize: '13px', color: '#64748b', fontWeight: 500 }}>
                    EcoVibe 2.0 · Campus Sustainability Platform
                </p>
            </footer>
        </div>
    )
}
