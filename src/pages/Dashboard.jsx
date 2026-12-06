import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { db } from '../lib/db'
import { generateEcoTips } from '../lib/ecoTips'
import { StatSkeleton } from '../components/LoadingSkeleton'
import {
    PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
    ResponsiveContainer
} from 'recharts'
import {
    ShoppingBag, MessageSquare, AlertTriangle, CheckCircle2, QrCode, Gift, Recycle,
    ChevronRight, ArrowUpRight, Lightbulb
} from 'lucide-react'

const COLORS = ['#065f46', '#10b981', '#3b82f6', '#f59e0b', '#8b5cf6']

const card = {
    background: '#ffffff',
    border: '1px solid #e7eee9',
    borderRadius: '22px',
    boxShadow: '0 4px 20px rgba(15, 23, 42, 0.035)'
}

export default function Dashboard() {
    const { user, profile } = useAuth()
    const navigate = useNavigate()
    const [stats, setStats] = useState(null)
    const [categoryData, setCategoryData] = useState([])
    const [weeklyData, setWeeklyData] = useState([])
    const [recentActivity, setRecentActivity] = useState([])
    const [leaderboard, setLeaderboard] = useState([])
    const [rank, setRank] = useState(0)
    const [tips, setTips] = useState([])
    const [chartRange, setChartRange] = useState('week')
    const [loading, setLoading] = useState(true)

    useEffect(() => { if (user) loadDashboard() }, [user, chartRange])

    async function loadDashboard() {
        try {
            const now = new Date()
            const rangeDays = chartRange === 'week' ? 7 : chartRange === 'month' ? 30 : 90
            const rangeStart = new Date(now.getTime() - rangeDays * 86400000).toISOString()

            const [leadersRaw, posts, reports, listings, completions, participations] = await Promise.all([
                db.getAll('profiles').catch(() => []),
                db.query('posts', { user_id: user?.id }).catch(() => []),
                db.query('waste_reports', { user_id: user?.id }).catch(() => []),
                db.query('marketplace_listings', { user_id: user?.id }).catch(() => []),
                db.query('challenge_completions', { user_id: user?.id }).catch(() => []),
                db.query('drive_participation', { user_id: user?.id }).catch(() => [])
            ])

            const leaders = leadersRaw || []
            const safePosts = posts || []
            const safeReports = reports || []
            const safeListings = listings || []
            const safeCompletions = completions || []
            const safeDrives = participations || []

            const totalCats = safeCompletions.length + safeDrives.length + safeListings.length + safePosts.length + safeReports.length
            const breakdown = [
                { name: 'Challenges', value: safeCompletions.length },
                { name: 'Eco Drives', value: safeDrives.length },
                { name: 'GreenSwap', value: safeListings.length },
                { name: 'Community', value: safePosts.length },
                { name: 'Reports', value: safeReports.length }
            ]
                .filter(item => item.value > 0)
                .map(item => ({
                    ...item,
                    pct: totalCats > 0 ? Math.round((item.value / totalCats) * 100) : 0
                }))
            setCategoryData(breakdown)

            const allUserEvents = [
                ...safePosts.map(p => p.created_at),
                ...safeReports.map(r => r.created_at),
                ...safeListings.map(l => l.created_at),
                ...safeCompletions.map(c => c.completed_at || c.created_at),
                ...safeDrives.map(d => d.joined_at || d.created_at)
            ].filter(Boolean)

            const dayMap = {}
            const buckets = chartRange === 'week' ? 7 : 6
            for (let i = buckets - 1; i >= 0; i--) {
                const d = new Date(now.getTime() - i * (chartRange === 'week' ? 86400000 : 5 * 86400000))
                const label = chartRange === 'week'
                    ? d.toLocaleDateString('en', { weekday: 'short' })
                    : d.toLocaleDateString('en', { month: 'short', day: 'numeric' })
                dayMap[label] = 0
            }
            const bucketKeys = Object.keys(dayMap)
            allUserEvents.forEach(ts => {
                if (new Date(ts) >= new Date(rangeStart)) {
                    if (chartRange === 'week') {
                        const key = new Date(ts).toLocaleDateString('en', { weekday: 'short' })
                        if (dayMap[key] !== undefined) dayMap[key] += 1
                    } else if (bucketKeys.length > 0) {
                        const diffDays = Math.floor((now.getTime() - new Date(ts).getTime()) / 86400000)
                        const idx = Math.max(0, Math.min(bucketKeys.length - 1, bucketKeys.length - 1 - Math.floor(diffDays / 5)))
                        dayMap[bucketKeys[idx]] += 1
                    }
                }
            })
            setWeeklyData(Object.entries(dayMap).map(([day, actions]) => ({ day, actions })))

            const sortedLeaders = (leaders || [])
                .filter(p => p.role !== 'admin')
                .sort((a, b) => (b.eco_points || 0) - (a.eco_points || 0))
                .slice(0, 6)
            setLeaderboard(sortedLeaders)
            const idx = sortedLeaders.findIndex(l => l.id === user?.id)
            setRank(idx >= 0 ? idx + 1 : '—')

            const formattedPosts = safePosts.map(p => ({
                ...p,
                act_type: 'post',
                tone: 'blue',
                title: 'Community Post',
                subtitle: (p.content || '').substring(0, 34) + ((p.content || '').length > 34 ? '...' : ''),
                points: p.points_awarded || 0,
                Icon: MessageSquare
            }))
            const formattedReports = safeReports.map(r => ({
                ...r,
                act_type: 'report',
                tone: 'rose',
                title: 'Campus Report',
                subtitle: `${r.type || 'issue'} · ${r.location || ''}`,
                points: r.status === 'resolved' ? 20 : 0,
                Icon: AlertTriangle
            }))
            const formattedListings = safeListings.map(l => ({
                ...l,
                act_type: 'listing',
                tone: 'teal',
                title: 'GreenSwap Item',
                subtitle: l.title || 'Item',
                points: 0,
                Icon: ShoppingBag
            }))
            const formattedCompletions = safeCompletions.map(c => ({
                ...c,
                created_at: c.completed_at || c.created_at,
                act_type: 'challenge',
                tone: 'purple',
                title: 'Challenge Submission',
                subtitle: `Status: ${c.status || 'pending'}`,
                points: 0,
                Icon: CheckCircle2
            }))

            const recent = [...formattedPosts, ...formattedReports, ...formattedListings, ...formattedCompletions]
                .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
                .slice(0, 5)
            setRecentActivity(recent)

            setStats({
                totalActions: allUserEvents.length,
                challengesDone: safeCompletions.filter(c => c.status === 'approved' || !c.status).length,
                drivesJoined: safeDrives.length,
                listingsCount: safeListings.length
            })
            setTips(generateEcoTips([]))
        } catch (err) { console.error('Dashboard error:', err) }
        finally { setLoading(false) }
    }

    if (loading) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px' }}>
                    {Array(4).fill(0).map((_, i) => <StatSkeleton key={i} />)}
                </div>
            </div>
        )
    }

    const monthlyGoal = 20
    const currentActions = stats?.totalActions || 0
    const remainingActions = Math.max(0, monthlyGoal - currentActions)
    const progressPct = Math.min(100, Math.round((currentActions / monthlyGoal) * 100))

    const quickActions = [
        { label: 'Swap Item', icon: Recycle, to: '/greenswap' },
        { label: 'Scan QR', icon: QrCode, to: '/eco-drives' },
        { label: 'Report Issue', icon: AlertTriangle, to: '/complaints' },
        { label: 'Redeem QR', icon: Gift, to: '/rewards' },
    ]

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            {/* Greeting Row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <p style={{ fontSize: '13px', color: '#64748b', fontWeight: 500 }}>Campus Overview</p>
                    <h1 style={{ fontSize: '26px', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
                        Welcome back, {profile?.name}
                    </h1>
                </div>
                <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                    padding: '8px 16px', borderRadius: '999px',
                    background: '#ffffff', border: '1px solid #e7eee9',
                    fontSize: '12.5px', fontWeight: 600, color: '#065f46'
                }}>
                    <span>{profile?.streak || 0}-day streak · Rank #{rank}</span>
                </div>
            </div>

            {/* Top Hero Bento: Signature Deep Emerald Wallet Card + Monthly Goal Card */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '18px' }}>
                {/* Hero Wallet Card (Fintech Total Balance aesthetic) */}
                <div style={{
                    borderRadius: '24px',
                    padding: '26px',
                    background: 'linear-gradient(135deg, #0b7a53 0%, #065f46 52%, #022c22 100%)',
                    color: 'white',
                    boxShadow: '0 18px 40px rgba(6, 78, 59, 0.22)',
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '190px'
                }}>
                    <div style={{
                        position: 'absolute', right: '-30px', top: '-30px',
                        width: '170px', height: '170px', borderRadius: '50%',
                        background: 'radial-gradient(circle, rgba(52,211,153,0.22) 0%, transparent 70%)',
                        pointerEvents: 'none'
                    }} />
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#d1fae5' }}>Total EcoPoints</span>
                        <span style={{
                            fontSize: '11px', fontWeight: 700, padding: '4px 10px', borderRadius: '999px',
                            background: 'rgba(255,255,255,0.14)', color: '#ffffff', letterSpacing: '0.5px'
                        }}>
                            {profile?.student_id || 'ECO2026'}
                        </span>
                    </div>

                    <div style={{ margin: '14px 0' }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                            <span style={{ fontSize: '42px', fontWeight: 700, fontFamily: 'Poppins, sans-serif', letterSpacing: '-0.03em', color: 'white' }}>
                                {profile?.eco_points || 0}
                            </span>
                            <span style={{ fontSize: '15px', fontWeight: 600, color: '#a7f3d0' }}>EcoPoints</span>
                        </div>
                        <div style={{
                            display: 'inline-flex', alignItems: 'center', gap: '6px',
                            marginTop: '6px', padding: '4px 10px', borderRadius: '999px',
                            background: 'rgba(52, 211, 153, 0.18)', color: '#6ee7b7',
                            fontSize: '12px', fontWeight: 600
                        }}>
                            ↑ {stats?.challengesDone || 0} challenges · {stats?.drivesJoined || 0} drives joined
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.14)' }}>
                        <span style={{ fontSize: '12px', color: '#a7f3d0' }}>Ready for Cafeteria & Stationery QR</span>
                        <button
                            type="button"
                            onClick={() => navigate('/rewards')}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: '5px',
                                padding: '7px 14px', borderRadius: '999px', border: 'none',
                                background: '#ffffff', color: '#064e3b', fontSize: '12px', fontWeight: 700, cursor: 'pointer'
                            }}
                        >
                            Redeem <ArrowUpRight size={13} />
                        </button>
                    </div>
                </div>

                {/* Monthly Sustainability Goal Card (Monthly Budget aesthetic) */}
                <div style={{
                    borderRadius: '24px',
                    padding: '26px',
                    background: 'linear-gradient(135deg, #065f46 0%, #044735 100%)',
                    color: 'white',
                    boxShadow: '0 18px 40px rgba(4, 71, 53, 0.18)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '190px'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#d1fae5' }}>Monthly Campus Goal</span>
                        <button
                            type="button"
                            onClick={() => navigate('/challenges')}
                            style={{
                                padding: '4px 12px', borderRadius: '999px',
                                background: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.2)',
                                color: 'white', fontSize: '11px', fontWeight: 600, cursor: 'pointer'
                            }}
                        >
                            View Goals
                        </button>
                    </div>

                    <div>
                        <p style={{ fontSize: '34px', fontWeight: 700, fontFamily: 'Poppins, sans-serif', color: 'white', lineHeight: 1.1 }}>
                            {currentActions} <span style={{ fontSize: '15px', fontWeight: 500, color: '#a7f3d0' }}>/ {monthlyGoal} actions</span>
                        </p>

                        {/* Crisp white pill progress track */}
                        <div style={{
                            marginTop: '14px', height: '10px', borderRadius: '999px',
                            background: 'rgba(255,255,255,0.2)', overflow: 'hidden'
                        }}>
                            <div style={{
                                width: `${progressPct}%`, height: '100%',
                                borderRadius: '999px', background: '#ffffff',
                                transition: 'width 0.5s ease'
                            }} />
                        </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#d1fae5', fontWeight: 600 }}>
                        <span>{progressPct}% completed</span>
                        <span>{remainingActions} remaining</span>
                    </div>
                </div>
            </div>

            {/* 4-Tile Quick Actions Strip (Send / Receive / Bills / More pattern) */}
            <div style={{ ...card, padding: '18px 20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }} className="quick-actions-grid">
                    {quickActions.map((qa) => (
                        <button
                            key={qa.label}
                            type="button"
                            onClick={() => navigate(qa.to)}
                            style={{
                                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                                padding: '14px 8px', borderRadius: '16px',
                                background: '#f8faf9', border: '1px solid #edf2ee',
                                cursor: 'pointer', transition: 'all 0.2s'
                            }}
                        >
                            <div style={{
                                width: '40px', height: '40px', borderRadius: '12px',
                                background: '#ecfdf5', color: '#065f46',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>
                                <qa.icon size={19} strokeWidth={1.85} />
                            </div>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{qa.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Analytics Row: Segmented Weekly Bar Chart + Activity Breakdown Donut */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: '20px' }}>
                {/* Bar Chart Card */}
                <div style={{ ...card, padding: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', gap: '10px', flexWrap: 'wrap' }}>
                        <div>
                            <h3 style={{ fontWeight: 700, color: '#0f172a', fontSize: '17px' }}>Activity Analytics</h3>
                            <p style={{ fontSize: '12px', color: '#64748b' }}>{currentActions} total eco actions</p>
                        </div>
                        <div style={{ display: 'flex', background: '#f1f5f3', padding: '4px', borderRadius: '999px', gap: '4px' }}>
                            {[
                                { id: 'week', label: 'Week' },
                                { id: 'month', label: 'Month' },
                                { id: 'all', label: 'Quarter' }
                            ].map(r => (
                                <button
                                    key={r.id}
                                    type="button"
                                    onClick={() => setChartRange(r.id)}
                                    style={{
                                        padding: '5px 12px', borderRadius: '999px', border: 'none',
                                        fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                                        background: chartRange === r.id ? '#065f46' : 'transparent',
                                        color: chartRange === r.id ? '#ffffff' : '#64748b'
                                    }}
                                >
                                    {r.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={weeklyData}>
                            <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                            <Tooltip
                                cursor={{ fill: '#f0fdf4' }}
                                contentStyle={{
                                    background: '#064e3b', border: 'none', borderRadius: '10px',
                                    color: 'white', fontSize: '12px', fontWeight: 600
                                }}
                                formatter={v => [`${v} actions`, 'Activity']}
                            />
                            <Bar dataKey="actions" fill="#0b7a53" radius={[8, 8, 8, 8]} barSize={28} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Breakdown Donut + Tip Card (Matching Budget Breakdown + Money Tip) */}
                <div style={{ ...card, padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
                    <div>
                        <h3 style={{ fontWeight: 700, color: '#0f172a', fontSize: '17px', marginBottom: '14px' }}>Activity Breakdown</h3>
                        {categoryData.length > 0 ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
                                <div style={{ position: 'relative', width: '150px', height: '150px', margin: '0 auto' }}>
                                    <ResponsiveContainer width={150} height={150}>
                                        <PieChart>
                                            <Pie
                                                data={categoryData}
                                                innerRadius={48}
                                                outerRadius={68}
                                                paddingAngle={3}
                                                dataKey="value"
                                                strokeWidth={0}
                                            >
                                                {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                            </Pie>
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div style={{
                                        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                                        alignItems: 'center', justifyContent: 'center', pointerEvents: 'none'
                                    }}>
                                        <span style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', fontFamily: 'Poppins, sans-serif' }}>{currentActions}</span>
                                        <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 600 }}>actions</span>
                                    </div>
                                </div>

                                <div style={{ flex: 1, minWidth: '150px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {categoryData.map((item, idx) => (
                                        <div key={item.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: COLORS[idx % COLORS.length] }} />
                                                <span style={{ color: '#334155', fontWeight: 500 }}>{item.name}</span>
                                            </div>
                                            <span style={{ fontWeight: 700, color: '#0f172a' }}>{item.pct}%</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
                                Complete challenges, swap items, or join drives to see your activity breakdown.
                            </div>
                        )}
                    </div>

                    {/* Mint Eco Tip Box (Money Tip pattern) */}
                    <div style={{
                        padding: '14px 16px', borderRadius: '16px',
                        background: '#ecfdf5', border: '1px solid #bbf7d0',
                        display: 'flex', alignItems: 'flex-start', gap: '12px'
                    }}>
                        <div style={{
                            width: '32px', height: '32px', minWidth: '32px', borderRadius: '10px',
                            background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                            <Lightbulb size={17} color="#059669" />
                        </div>
                        <div>
                            <p style={{ fontSize: '13px', fontWeight: 700, color: '#065f46' }}>Campus Eco Tip</p>
                            <p style={{ fontSize: '12px', color: '#047857', marginTop: '2px', lineHeight: 1.45 }}>
                                {tips[0] || 'Keep going! Join an upcoming campus Eco Drive or swap books on GreenSwap.'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Row: Recent Activity Rows & Campus Leaderboard */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: '20px' }}>
                {/* Recent Activity (Transactions style) */}
                <div style={{ ...card, padding: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <h3 style={{ fontWeight: 700, color: '#0f172a', fontSize: '17px' }}>Recent Activity</h3>
                        <button
                            type="button"
                            onClick={() => navigate('/feed')}
                            style={{ background: 'none', border: 'none', color: '#065f46', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '2px' }}
                        >
                            See All <ChevronRight size={14} />
                        </button>
                    </div>
                    {recentActivity.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {recentActivity.map(log => {
                                const Icon = log.Icon
                                return (
                                    <div key={log.id} style={{
                                        display: 'flex', alignItems: 'center', gap: '12px',
                                        padding: '10px 12px', borderRadius: '14px',
                                        background: '#f8faf9', border: '1px solid #edf2ee'
                                    }}>
                                        <div style={{
                                            width: '36px', height: '36px', borderRadius: '10px',
                                            background: '#ecfdf5', color: '#065f46',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                                        }}>
                                            <Icon size={16} strokeWidth={1.85} />
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <p style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>{log.title}</p>
                                            <p style={{ fontSize: '12px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {log.subtitle}
                                            </p>
                                        </div>
                                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                            {log.points > 0 && (
                                                <p style={{ fontSize: '13px', fontWeight: 700, color: '#059669' }}>+{log.points} pts</p>
                                            )}
                                            <p style={{ fontSize: '11px', color: '#94a3b8' }}>
                                                {new Date(log.created_at).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                                            </p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        <p style={{ fontSize: '14px', color: '#94a3b8', textAlign: 'center', padding: '32px 0' }}>
                            No activity yet — try swapping an item or joining an Eco Drive!
                        </p>
                    )}
                </div>

                {/* Campus Leaderboard */}
                <div style={{ ...card, padding: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <h3 style={{ fontWeight: 700, color: '#0f172a', fontSize: '17px' }}>Campus Leaderboard</h3>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#065f46' }}>Top Students</span>
                    </div>
                    {leaderboard.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {leaderboard.map((p, i) => {
                                const isMe = p.id === user?.id
                                return (
                                    <div key={p.id} style={{
                                        display: 'flex', alignItems: 'center', gap: '12px',
                                        padding: '10px 14px', borderRadius: '14px',
                                        background: isMe ? '#ecfdf5' : '#f8faf9',
                                        border: isMe ? '1px solid #a7f3d0' : '1px solid #edf2ee'
                                    }}>
                                        <span style={{
                                            width: '30px', height: '30px', display: 'flex', alignItems: 'center',
                                            justifyContent: 'center', borderRadius: '999px', fontSize: '12px', fontWeight: 800,
                                            background: i === 0 ? '#fef3c7' : i === 1 ? '#e2e8f0' : i === 2 ? '#ffedd5' : '#ffffff',
                                            color: i === 0 ? '#b45309' : i === 1 ? '#334155' : i === 2 ? '#c2410c' : '#64748b'
                                        }}>{i + 1}</span>
                                        <div style={{ flex: 1 }}>
                                            <p style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>{p.name}</p>
                                            <p style={{ fontSize: '11px', color: '#64748b' }}>{p.student_id}</p>
                                        </div>
                                        <span style={{ fontSize: '14px', fontWeight: 700, color: '#065f46', fontFamily: 'Poppins, sans-serif' }}>
                                            {p.eco_points} pts
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        <p style={{ fontSize: '14px', color: '#94a3b8', textAlign: 'center', padding: '16px 0' }}>No rankings yet</p>
                    )}
                </div>
            </div>

            <style>{`
                @media (max-width: 640px) {
                    .quick-actions-grid { grid-template-columns: repeat(2, 1fr) !important; }
                }
            `}</style>
        </div>
    )
}
