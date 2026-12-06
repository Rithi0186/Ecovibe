import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../components/Toast'
import { db } from '../lib/db'
import { StatSkeleton } from '../components/LoadingSkeleton'
import Modal from '../components/Modal'
import QRCardModal from '../components/QRCardModal'
import {
    Gift, Star, Coffee, Ticket, TreePine, ShoppingBag, Loader2,
    History, PenTool, QrCode, Utensils, Sparkles
} from 'lucide-react'

const card = {
    background: '#ffffff',
    border: '1px solid #e2e8e4',
    borderRadius: '20px',
    boxShadow: '0 4px 20px rgba(11, 41, 32, 0.04)'
}

function getRewardCategory(reward) {
    const text = `${reward?.title || ''} ${reward?.vendor || ''} ${reward?.description || ''}`.toLowerCase()
    if (text.includes('canteen') || text.includes('café') || text.includes('cafe') || text.includes('coffee') || text.includes('cafeteria') || text.includes('meal') || text.includes('snack')) {
        return 'cafeteria'
    }
    if (text.includes('stationery') || text.includes('notebook') || text.includes('pen') || text.includes('store') || text.includes('book')) {
        return 'stationery'
    }
    return 'campus'
}

export default function Rewards() {
    const { user, profile, updateProfile } = useAuth()
    const toast = useToast()
    const [rewards, setRewards] = useState([])
    const [redemptions, setRedemptions] = useState([])
    const [loading, setLoading] = useState(true)
    const [redeeming, setRedeeming] = useState(null)
    const [confirmModal, setConfirmModal] = useState(null)
    const [showCode, setShowCode] = useState(null)
    const [activeTab, setActiveTab] = useState('rewards')
    const [categoryFilter, setCategoryFilter] = useState('all')
    const [copiedCode, setCopiedCode] = useState(false)

    useEffect(() => {
        if (user?.id) loadData()
    }, [user?.id])

    async function loadData() {
        try {
            const [allRewards, reds] = await Promise.all([
                db.getAll('rewards').catch(() => []),
                db.query('redemptions', { user_id: user.id }).catch(() => [])
            ])
            const activeRewards = (allRewards || [])
                .filter(r => r.active !== false)
                .sort((a, b) => (a.points_cost || 0) - (b.points_cost || 0))
            setRewards(activeRewards)

            const enriched = (reds || [])
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .map(r => ({
                    ...r,
                    rewards: (allRewards || []).find(rew => rew.id === r.reward_id)
                }))

            setRedemptions(enriched)
        } catch (err) {
            console.error('Rewards load error:', err)
        } finally {
            setLoading(false)
        }
    }

    function requestRedeem(reward) {
        if ((profile?.eco_points || 0) < reward.points_cost) {
            toast.warning(`Insufficient EcoPoints! You need ${reward.points_cost - (profile?.eco_points || 0)} more.`)
            return
        }
        setConfirmModal(reward)
    }

    async function confirmAndRedeem() {
        const reward = confirmModal
        if (!reward) return

        setRedeeming(reward.id)
        try {
            const code = `EV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
            const createdAt = new Date().toISOString()

            const created = await db.insert('redemptions', {
                reward_id: reward.id,
                user_id: user.id,
                points_spent: reward.points_cost,
                code,
                status: 'active',
                created_at: createdAt
            })

            const currentPoints = profile?.eco_points || 0
            await updateProfile({ eco_points: Math.max(0, currentPoints - reward.points_cost) })

            setConfirmModal(null)
            setShowCode({
                id: created?.id,
                reward,
                code,
                status: 'active',
                created_at: createdAt
            })
            toast.success(`QR Voucher ready for ${reward.vendor}! 🎉`)
            await loadData()
        } catch (err) {
            console.error('Redeem error:', err)
            toast.error(err.message || 'Failed to process redemption')
        } finally {
            setRedeeming(null)
        }
    }

    async function markVoucherUsed(voucher) {
        if (!voucher?.id) {
            setShowCode(prev => prev ? { ...prev, status: 'used' } : null)
            return
        }
        try {
            await db.update('redemptions', voucher.id, { status: 'used' })
            setShowCode(prev => prev ? { ...prev, status: 'used' } : null)
            toast.success('Voucher marked as redeemed at counter ✓')
            await loadData()
        } catch (err) {
            toast.error(err.message || 'Could not update voucher status')
        }
    }

    function copyCodeText(code) {
        navigator.clipboard?.writeText(code)
        setCopiedCode(true)
        toast.success('Voucher code copied!')
        setTimeout(() => setCopiedCode(false), 2000)
    }

    function getIcon(iconName) {
        const iconMap = {
            'coffee': Coffee,
            'utensils': Utensils,
            'gift': Gift,
            'shopping-bag': ShoppingBag,
            'ticket': Ticket,
            'tree': TreePine,
            'tree-pine': TreePine,
            'star': Star,
            'pen-tool': PenTool
        }
        return iconMap[iconName] || Gift
    }

    const filteredRewards = rewards.filter(r => {
        if (categoryFilter === 'all') return true
        return getRewardCategory(r) === categoryFilter
    })

    if (loading) {
        return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px' }}>
                {Array(6).fill(0).map((_, i) => <StatSkeleton key={i} />)}
            </div>
        )
    }

    const qrPayload = showCode
        ? JSON.stringify({
            app: 'EcoVibe',
            voucher: showCode.code,
            reward: showCode.reward?.title || 'Campus Reward',
            vendor: showCode.reward?.vendor || 'Campus Partner',
            studentId: profile?.student_id || user?.id,
            issuedAt: showCode.created_at || new Date().toISOString()
        })
        : ''

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'Poppins, sans-serif' }}>Campus Rewards Hub</h1>
                    <p style={{ color: '#6b7280', marginTop: '4px', fontSize: '14px' }}>
                        Redeem EcoPoints for instant QR passes at Campus Cafeterias, Café & Stationery Store
                    </p>
                </div>
                <div style={{ ...card, padding: '14px 22px', display: 'flex', alignItems: 'center', gap: '12px', border: '1.5px solid #fcd34d', background: '#fffbeb' }}>
                    <Star size={24} color="#f59e0b" fill="#f59e0b" />
                    <div>
                        <p style={{ fontSize: '11px', color: '#92400e', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Available Balance</p>
                        <p style={{ fontWeight: 800, fontSize: '24px', color: '#1f2937', lineHeight: 1 }}>{profile?.eco_points || 0} pts</p>
                    </div>
                </div>
            </div>

            {/* Primary Tabs */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', background: 'rgba(0,0,0,0.04)', padding: '5px', borderRadius: '14px', width: 'fit-content' }}>
                    {[
                        { id: 'rewards', label: 'Rewards Store', icon: ShoppingBag },
                        { id: 'history', label: `My QR Vouchers (${redemptions.length})`, icon: QrCode }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '8px',
                                padding: '9px 18px', borderRadius: '10px', fontSize: '14px', fontWeight: 600,
                                border: 'none', cursor: 'pointer', transition: 'all 0.2s',
                                background: activeTab === tab.id ? 'white' : 'transparent',
                                color: activeTab === tab.id ? '#15803d' : '#6b7280',
                                boxShadow: activeTab === tab.id ? '0 2px 8px rgba(0,0,0,0.06)' : 'none'
                            }}
                        >
                            <tab.icon size={16} /> {tab.label}
                        </button>
                    ))}
                </div>

                {activeTab === 'rewards' && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {[
                            { id: 'all', label: 'All Perks' },
                            { id: 'cafeteria', label: '☕ Cafeteria & Café' },
                            { id: 'stationery', label: '✏️ Stationery & Store' },
                            { id: 'campus', label: '🌱 Campus Events' }
                        ].map(cat => (
                            <button
                                key={cat.id}
                                onClick={() => setCategoryFilter(cat.id)}
                                style={{
                                    padding: '8px 16px', borderRadius: '999px', fontSize: '12.5px', fontWeight: 600,
                                    border: categoryFilter === cat.id ? 'none' : '1px solid #e7eee9',
                                    background: categoryFilter === cat.id ? '#065f46' : 'white',
                                    color: categoryFilter === cat.id ? 'white' : '#475569',
                                    cursor: 'pointer',
                                    boxShadow: categoryFilter === cat.id ? '0 4px 12px rgba(6, 95, 70, 0.2)' : 'none'
                                }}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {activeTab === 'rewards' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))', gap: '18px' }}>
                    {filteredRewards.map(reward => {
                        const Icon = getIcon(reward.icon)
                        const canAfford = (profile?.eco_points || 0) >= reward.points_cost
                        const cat = getRewardCategory(reward)
                        const badgeColors = cat === 'cafeteria'
                            ? { bg: '#fff7ed', color: '#c2410c', label: 'Cafeteria QR' }
                            : cat === 'stationery'
                                ? { bg: '#eff6ff', color: '#1d4ed8', label: 'Stationery QR' }
                                : { bg: '#f0fdf4', color: '#15803d', label: 'Campus QR' }

                        return (
                            <div key={reward.id} className="glass-card" style={{ ...card, padding: '22px', display: 'flex', flexDirection: 'column' }}>
                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '14px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{
                                            width: '44px', height: '44px', minWidth: '44px', borderRadius: '12px',
                                            background: '#ecfdf5', color: '#065f46',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                                        }}>
                                            <Icon size={20} strokeWidth={1.85} />
                                        </div>
                                        <div>
                                            <h3 style={{ fontWeight: 700, color: '#111827', fontSize: '16px' }}>{reward.title}</h3>
                                            <span style={{ fontSize: '12px', color: '#059669', fontWeight: 600 }}>{reward.vendor}</span>
                                        </div>
                                    </div>
                                    <span style={{
                                        padding: '4px 9px', borderRadius: '999px', fontSize: '10px', fontWeight: 700,
                                        background: badgeColors.bg, color: badgeColors.color, whiteSpace: 'nowrap'
                                    }}>
                                        {badgeColors.label}
                                    </span>
                                </div>

                                <p style={{ fontSize: '13px', color: '#6b7280', lineHeight: 1.6, marginBottom: '20px', flex: 1 }}>
                                    {reward.description}
                                </p>

                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '14px', borderTop: '1px solid #f3f4f6' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <Star size={16} color="#f59e0b" fill="#f59e0b" />
                                        <span style={{ fontWeight: 800, fontSize: '18px', color: '#1f2937' }}>{reward.points_cost}</span>
                                        <span style={{ fontSize: '12px', color: '#9ca3af' }}>pts</span>
                                    </div>
                                    <button
                                        onClick={() => requestRedeem(reward)}
                                        disabled={!canAfford || redeeming === reward.id}
                                        className="eco-btn"
                                        style={{
                                            padding: '9px 18px', borderRadius: '12px', fontSize: '13px',
                                            opacity: canAfford ? 1 : 0.48,
                                            cursor: canAfford ? 'pointer' : 'not-allowed',
                                            display: 'flex', alignItems: 'center', gap: '6px'
                                        }}
                                    >
                                        {redeeming === reward.id
                                            ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
                                            : <QrCode size={15} />}
                                        {canAfford ? 'Redeem & Get QR' : `Need ${reward.points_cost - (profile?.eco_points || 0)} more`}
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {redemptions.length > 0 ? (
                        redemptions.map(r => {
                            const isUsed = r.status === 'used'
                            return (
                                <div key={r.id} style={{ ...card, padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                                    <div style={{
                                        width: '42px', height: '42px', borderRadius: '12px',
                                        background: isUsed ? '#f1f5f9' : '#ecfdf5',
                                        color: isUsed ? '#94a3b8' : '#065f46',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                                    }}>
                                        <Ticket size={20} strokeWidth={1.85} />
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <p style={{ fontWeight: 700, fontSize: '16px', color: '#1f2937' }}>{r.rewards?.title || 'Campus Coupon'}</p>
                                            <span style={{
                                                padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 700,
                                                background: isUsed ? '#f3f4f6' : '#dcfce7',
                                                color: isUsed ? '#6b7280' : '#166534'
                                            }}>
                                                {isUsed ? 'USED' : 'ACTIVE'}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
                                            {r.rewards?.vendor || 'Campus Partner'} · Redeemed {new Date(r.created_at).toLocaleDateString()} · <span style={{ fontFamily: 'monospace' }}>{r.code}</span>
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setShowCode({ id: r.id, reward: r.rewards, code: r.code, status: r.status, created_at: r.created_at })}
                                        style={{
                                            display: 'flex', alignItems: 'center', gap: '8px',
                                            padding: '10px 18px', borderRadius: '10px', fontSize: '13px', fontWeight: 700,
                                            border: '1.5px solid #10b981', background: 'white', color: '#059669',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <QrCode size={16} /> Show QR Pass
                                    </button>
                                </div>
                            )
                        })
                    ) : (
                        <div style={{ ...card, textAlign: 'center', padding: '56px 24px', color: '#9ca3af' }}>
                            <History size={46} style={{ margin: '0 auto 14px', opacity: 0.35 }} />
                            <p style={{ fontWeight: 600, color: '#374151' }}>No redeemed vouchers yet.</p>
                            <p style={{ fontSize: '13px', marginTop: '4px' }}>Redeem any Cafeteria or Stationery reward to generate a scannable QR pass.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Confirm Redemption Modal */}
            <Modal isOpen={!!confirmModal} onClose={() => setConfirmModal(null)} title="Confirm Reward Redemption" size="sm">
                {confirmModal && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ padding: '18px', borderRadius: '16px', background: 'linear-gradient(135deg, #f0fdf4, #ecfdf5)', border: '1px solid #bbf7d0' }}>
                            <p style={{ fontSize: '12px', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>{confirmModal.vendor}</p>
                            <h3 style={{ fontSize: '19px', fontWeight: 800, color: '#14532d', marginTop: '4px' }}>{confirmModal.title}</h3>
                            <p style={{ fontSize: '13px', color: '#15803d', marginTop: '6px' }}>{confirmModal.description}</p>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '14px', background: '#f9fafb', borderRadius: '12px', fontSize: '14px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: '#6b7280' }}>Current Balance</span>
                                <span style={{ fontWeight: 700 }}>{profile?.eco_points || 0} pts</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: '#6b7280' }}>Reward Cost</span>
                                <span style={{ fontWeight: 700, color: '#d97706' }}>-{confirmModal.points_cost} pts</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px dashed #e5e7eb' }}>
                                <span style={{ fontWeight: 600, color: '#374151' }}>Remaining Balance</span>
                                <span style={{ fontWeight: 800, color: '#15803d' }}>{(profile?.eco_points || 0) - confirmModal.points_cost} pts</span>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                                type="button"
                                onClick={() => setConfirmModal(null)}
                                style={{
                                    flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #e5e7eb',
                                    background: 'white', color: '#4b5563', fontWeight: 600, cursor: 'pointer'
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={!!redeeming}
                                onClick={confirmAndRedeem}
                                className="eco-btn"
                                style={{ flex: 1.5, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                            >
                                {redeeming ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Sparkles size={16} />}
                                Confirm & Get QR
                            </button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Digital QR Voucher Pass Modal */}
            <QRCardModal
                isOpen={!!showCode}
                onClose={() => setShowCode(null)}
                qrValue={qrPayload}
                badge={showCode?.status === 'used' ? 'Already Redeemed' : `${showCode?.reward?.vendor || 'Campus Partner'} · Active`}
                title={`Scan to redeem ${showCode?.reward?.title || 'your reward'}`}
                subtitle={`Show this code at the ${showCode?.reward?.vendor || 'campus'} counter to verify and claim your reward.`}
                code={showCode?.code}
                isUsed={showCode?.status === 'used'}
                copied={copiedCode}
                onCopyCode={() => showCode && copyCodeText(showCode.code)}
                onMarkUsed={() => showCode && markVoucherUsed(showCode)}
            />

            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
    )
}
