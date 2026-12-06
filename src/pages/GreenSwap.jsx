import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../components/Toast'
import { db } from '../lib/db'
import Modal from '../components/Modal'
import { ListSkeleton } from '../components/LoadingSkeleton'
import {
    ShoppingBag, Plus, Search, Loader2, Tag,
    X, ArrowRight, Package, Palette, MessageCircle,
    Pencil, Trash2, CheckCircle, RotateCcw, Upload, UserCheck, Users
} from 'lucide-react'

const CATEGORIES = {
    exchange: ['Books', 'Stationery', 'Electronics', 'Clothing', 'Sports', 'Other'],
    craft: ['Home Decor', 'Accessories', 'Art', 'Bags', 'Stationery', 'Other'],
}
const CONDITIONS = ['Like New', 'Good', 'Fair', 'Well Used']
const CAMPUS_LOCATIONS = [
    'Main Library', 'Canteen Block', 'Admin Block', 'Main Gate',
    'Hostel Complex', 'Stationery Shop', 'Pickup Zone', 'Cafeteria',
    'Sports Ground', 'Parking Area'
]

const card = {
    background: '#ffffff',
    border: '1px solid #e2e8e4',
    borderRadius: '20px',
    boxShadow: '0 4px 20px rgba(11, 41, 32, 0.04)'
}
const inputStyle = {
    width: '100%', padding: '11px 14px', border: '1.5px solid #dbe5df',
    borderRadius: '12px', fontSize: '14px', fontFamily: 'Poppins, sans-serif',
    outline: 'none', background: 'white', boxSizing: 'border-box',
    transition: 'border-color 0.2s, box-shadow 0.2s'
}
const btnGreen = {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
    padding: '12px 22px', borderRadius: '12px', fontSize: '14px', fontWeight: 600,
    border: 'none', cursor: 'pointer', width: '100%',
    background: 'linear-gradient(135deg, #059669, #065f46)',
    color: 'white', boxShadow: '0 6px 16px rgba(5,150,105,0.24)'
}

function parseImages(images) {
    if (!images) return []
    if (Array.isArray(images)) return images.filter(Boolean)
    if (typeof images === 'string') {
        const trimmed = images.trim()
        if (!trimmed) return []
        if (trimmed.startsWith('[')) {
            try {
                const parsed = JSON.parse(trimmed)
                return Array.isArray(parsed) ? parsed.filter(Boolean) : []
            } catch {
                return []
            }
        }
        return trimmed.split(',').map(s => s.trim()).filter(s => s.startsWith('http') || s.startsWith('data:') || s.startsWith('/'))
    }
    return []
}

function getFirstImage(images) {
    return parseImages(images)[0] || null
}

const emptyForm = (profile, activeTab) => ({
    type: activeTab || 'exchange',
    title: '',
    description: '',
    category: '',
    subcategory: '',
    condition: 'Good',
    priceType: 'free',
    priceAmount: '',
    pickupPoint: '',
    sellerRollNo: profile?.student_id || '',
    sellerPhone: '',
    existingImages: []
})

export default function GreenSwap() {
    const { user, profile } = useAuth()
    const toast = useToast()
    const [tab, setTab] = useState('exchange')
    const [scope, setScope] = useState('all') // 'all' | 'others' | 'mine'
    const [allListings, setAllListings] = useState([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [editingListing, setEditingListing] = useState(null)
    const [selectedListing, setSelectedListing] = useState(null)
    const [activeGalleryIdx, setActiveGalleryIdx] = useState(0)
    const [search, setSearch] = useState('')
    const [catFilter, setCatFilter] = useState('')
    const [sortBy, setSortBy] = useState('newest')
    const [myRequests, setMyRequests] = useState([])
    const [allRequests, setAllRequests] = useState([])

    // Buyer request form state
    const [requestModal, setRequestModal] = useState(null)
    const [buyerForm, setBuyerForm] = useState({ rollNo: '', name: '', pickupPoint: '' })
    const [requesting, setRequesting] = useState(false)

    // Create/Edit form state
    const [form, setForm] = useState(() => emptyForm(profile, 'exchange'))
    const [saving, setSaving] = useState(false)
    const [newFiles, setNewFiles] = useState([]) // [{ file, preview }]
    const [deletingId, setDeletingId] = useState(null)

    useEffect(() => {
        loadListings()
    }, [tab])

    useEffect(() => {
        setCatFilter('')
    }, [tab])

    async function loadListings() {
        setLoading(true)
        try {
            const [dataRaw, profiles, reqs] = await Promise.all([
                db.getAll('marketplace_listings').catch(() => []),
                db.getAll('profiles').catch(() => []),
                db.query('swap_requests', {}).catch(() => [])
            ])

            const profileMap = (profiles || []).reduce((acc, p) => {
                acc[p.id] = p
                return acc
            }, {})

            const enriched = (dataRaw || [])
                .filter(l => l.type === tab && l.status !== 'removed')
                .map(l => ({ ...l, profiles: profileMap[l.user_id] }))

            setAllListings(enriched)

            const userReqs = (reqs || []).filter(r => r.buyer_id === user?.id || r.seller_id === user?.id)
            setMyRequests(userReqs)

            const activeReqs = (reqs || []).filter(r => r.status === 'pending' || r.status === 'accepted')
            setAllRequests(activeReqs)
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    function openCreateModal() {
        setEditingListing(null)
        setForm(emptyForm(profile, tab))
        setNewFiles([])
        setShowModal(true)
    }

    function openEditModal(listing) {
        setEditingListing(listing)
        setForm({
            type: listing.type || tab,
            title: listing.title || '',
            description: listing.description || '',
            category: listing.category || '',
            subcategory: listing.subcategory || '',
            condition: listing.condition || 'Good',
            priceType: listing.price_type || 'free',
            priceAmount: listing.price_amount ? String(listing.price_amount) : '',
            pickupPoint: listing.pickup_point || '',
            sellerRollNo: listing.seller_roll_no || listing.student_id || profile?.student_id || '',
            sellerPhone: listing.seller_phone || '',
            existingImages: parseImages(listing.images)
        })
        setNewFiles([])
        setSelectedListing(null)
        setShowModal(true)
    }

    function closeFormModal() {
        setShowModal(false)
        setEditingListing(null)
        setNewFiles([])
    }

    function handleSelectImages(filesList) {
        const incoming = Array.from(filesList || [])
        if (incoming.length === 0) return

        const currentCount = form.existingImages.length + newFiles.length
        const remainingSlots = Math.max(0, 4 - currentCount)
        if (remainingSlots === 0) {
            toast.warning('Maximum 4 images allowed per listing')
            return
        }

        const valid = incoming.filter(f => {
            if (!f.type.startsWith('image/')) {
                toast.warning(`${f.name} is not an image file`)
                return false
            }
            if (f.size > 10 * 1024 * 1024) {
                toast.warning(`${f.name} exceeds 10MB limit`)
                return false
            }
            return true
        }).slice(0, remainingSlots)

        valid.forEach(file => {
            const reader = new FileReader()
            reader.onload = (ev) => {
                setNewFiles(prev => [...prev, { file, preview: ev.target.result }].slice(0, 4 - form.existingImages.length))
            }
            reader.readAsDataURL(file)
        })
    }

    function removeExistingImage(idx) {
        setForm(prev => ({
            ...prev,
            existingImages: prev.existingImages.filter((_, i) => i !== idx)
        }))
    }

    function removeNewFile(idx) {
        setNewFiles(prev => prev.filter((_, i) => i !== idx))
    }

    async function handleSaveListing(e) {
        e.preventDefault()
        if (!form.title.trim() || !form.category) {
            toast.warning('Please fill in title and category')
            return
        }

        setSaving(true)
        try {
            const uploadedUrls = []
            for (const item of newFiles) {
                const path = `${user.id}/${Date.now()}-${item.file.name}`
                const uploaded = await db.upload('marketplace_images', path, item.file)
                if (uploaded?.url) {
                    uploadedUrls.push(uploaded.url)
                }
            }

            const finalImages = [...form.existingImages, ...uploadedUrls]
            const payload = {
                type: form.type || tab,
                title: form.title.trim(),
                description: form.description.trim(),
                category: form.category,
                condition: form.condition,
                price_type: form.priceType,
                price_amount: (form.priceType === 'minimal' || form.priceType === 'custom')
                    ? (parseFloat(form.priceAmount) || 0)
                    : 0,
                seller_roll_no: form.sellerRollNo.trim(),
                seller_phone: form.sellerPhone.trim(),
                pickup_point: form.pickupPoint,
                images: finalImages,
            }

            if (editingListing) {
                await db.update('marketplace_listings', editingListing.id, payload)
                toast.success('Listing updated! ✨')
            } else {
                await db.insert('marketplace_listings', {
                    ...payload,
                    user_id: user.id,
                    student_id: profile?.student_id,
                    status: 'active',
                })
                toast.success('Listing created! 🎉')
            }

            closeFormModal()
            await loadListings()
        } catch (err) {
            toast.error(err.message || 'Failed to save listing')
        } finally {
            setSaving(false)
        }
    }

    async function handleToggleStatus(listing) {
        const nextStatus = listing.status === 'sold' ? 'active' : 'sold'
        try {
            await db.update('marketplace_listings', listing.id, { status: nextStatus })
            toast.success(nextStatus === 'sold' ? 'Marked as Sold' : 'Listing reactivated!')
            if (selectedListing?.id === listing.id) {
                setSelectedListing({ ...listing, status: nextStatus })
            }
            await loadListings()
        } catch (err) {
            toast.error(err.message || 'Failed to update status')
        }
    }

    async function handleDeleteListing(listing) {
        setDeletingId(listing.id)
        try {
            await db.remove('marketplace_listings', listing.id)
            toast.success('Listing deleted')
            if (selectedListing?.id === listing.id) setSelectedListing(null)
            await loadListings()
        } catch (err) {
            toast.error(err.message || 'Failed to delete listing')
        } finally {
            setDeletingId(null)
        }
    }

    function openRequestModal(listing) {
        setBuyerForm({ rollNo: profile?.student_id || '', name: profile?.name || '', pickupPoint: listing.pickup_point || '' })
        setRequestModal(listing)
    }

    async function handleRequest(e) {
        e.preventDefault()
        if (!buyerForm.rollNo.trim() || !buyerForm.name.trim() || !buyerForm.pickupPoint) {
            toast.warning('Please fill in all fields')
            return
        }
        setRequesting(true)
        try {
            const message = `📋 Buyer Details:\n• Name: ${buyerForm.name.trim()}\n• Roll No: ${buyerForm.rollNo.trim()}\n• Pickup Point: ${buyerForm.pickupPoint}\n\nInterested in: "${requestModal.title}"`
            await db.insert('swap_requests', {
                listing_id: requestModal.id, buyer_id: user.id, seller_id: requestModal.user_id,
                message, status: 'pending',
            })
            toast.success('Request sent with your details! The seller will be notified. 📬')
            setRequestModal(null)
            await loadListings()
        } catch (err) {
            toast.error(err.message || 'Failed to send request')
        } finally {
            setRequesting(false)
        }
    }

    async function handleRequestAction(reqId, status) {
        try {
            const req = await db.getById('swap_requests', reqId)
            await db.update('swap_requests', reqId, { status })

            if (status === 'accepted' && req) {
                await db.update('marketplace_listings', req.listing_id, { status: 'sold' })
                const otherReqs = await db.query('swap_requests', { listing_id: req.listing_id, status: 'pending' })
                for (const oReq of otherReqs) {
                    if (oReq.id !== reqId) {
                        await db.update('swap_requests', oReq.id, { status: 'rejected' })
                    }
                }
            }

            toast.success(`Request ${status}`)
            await loadListings()
        } catch (err) {
            toast.error(err.message)
        }
    }

    function isListingRequested(listingId) {
        return allRequests.some(r => r.listing_id === listingId)
    }

    const myListingsCount = allListings.filter(l => l.user_id === user?.id).length
    const othersListingsCount = allListings.filter(l => l.user_id !== user?.id && l.status === 'active').length
    const activeAllCount = allListings.filter(l => l.status === 'active').length

    const filtered = allListings
        .filter(l => {
            if (scope === 'mine') return l.user_id === user?.id
            if (scope === 'others') return l.user_id !== user?.id && l.status === 'active'
            return l.status === 'active'
        })
        .filter(l => !catFilter || l.category === catFilter)
        .filter(l => !search || l.title?.toLowerCase().includes(search.toLowerCase()) || l.description?.toLowerCase().includes(search.toLowerCase()))
        .sort((a, b) => {
            if (sortBy === 'price_low') return (a.price_amount || 0) - (b.price_amount || 0)
            if (sortBy === 'price_high') return (b.price_amount || 0) - (a.price_amount || 0)
            return new Date(b.created_at) - new Date(a.created_at)
        })

    const pendingRequests = myRequests.filter(r => r.seller_id === user?.id && r.status === 'pending')

    const priceTagStyle = (type) => {
        const colors = {
            free: { bg: '#dcfce7', color: '#166534' },
            swap: { bg: '#dbeafe', color: '#1d4ed8' }
        }
        const { bg, color } = colors[type] || { bg: '#ffedd5', color: '#c2410c' }
        return {
            padding: '3px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: 700,
            textTransform: 'uppercase', background: bg, color, whiteSpace: 'nowrap'
        }
    }

    const totalSelectedImages = form.existingImages.length + newFiles.length
    const selectedGallery = selectedListing ? parseImages(selectedListing.images) : []

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'Poppins, sans-serif' }}>GreenSwap</h1>
                    <p style={{ color: '#6b7280', marginTop: '4px', fontSize: '14px' }}>Swap, share, and manage sustainable campus finds</p>
                </div>
                <button onClick={openCreateModal} style={{ ...btnGreen, width: 'auto', padding: '11px 20px', fontSize: '14px' }}>
                    <Plus size={16} /> Create Listing
                </button>
            </div>

            {/* Category Mode + Ownership Space Switcher */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[
                        { key: 'exchange', icon: Package, label: 'Student Exchange' },
                        { key: 'craft', icon: Palette, label: 'Waste-to-Craft' }
                    ].map(t => (
                        <button key={t.key} onClick={() => setTab(t.key)} style={{
                            display: 'flex', alignItems: 'center', gap: '8px',
                            padding: '10px 20px', borderRadius: '999px', fontSize: '13.5px', fontWeight: 600,
                            border: tab === t.key ? 'none' : '1px solid #e7eee9', cursor: 'pointer',
                            background: tab === t.key ? 'linear-gradient(135deg, #0b7a53, #065f46)' : 'white',
                            color: tab === t.key ? 'white' : '#475569',
                            boxShadow: tab === t.key ? '0 6px 16px rgba(6,95,70,0.22)' : 'none',
                            transition: 'all 0.2s'
                        }}>
                            <t.icon size={16} /> {t.label}
                        </button>
                    ))}
                </div>

                {/* Separate Space: All / Community / My Listings */}
                <div style={{
                    display: 'flex', background: 'rgba(255,255,255,0.8)', padding: '4px',
                    borderRadius: '12px', border: '1px solid #e5e7eb', gap: '4px', flexWrap: 'wrap'
                }}>
                    {[
                        { key: 'all', icon: ShoppingBag, label: `All (${activeAllCount})` },
                        { key: 'others', icon: Users, label: `Community (${othersListingsCount})` },
                        { key: 'mine', icon: UserCheck, label: `My Listings (${myListingsCount})` }
                    ].map(s => (
                        <button key={s.key} onClick={() => setScope(s.key)} style={{
                            display: 'flex', alignItems: 'center', gap: '6px',
                            padding: '7px 14px', borderRadius: '999px', fontSize: '12.5px', fontWeight: 600,
                            border: 'none', cursor: 'pointer', transition: 'all 0.2s',
                            background: scope === s.key ? '#065f46' : 'transparent',
                            color: scope === s.key ? '#ffffff' : '#64748b'
                        }}>
                            <s.icon size={14} /> {s.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Pending Requests */}
            {pendingRequests.length > 0 && (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '16px', padding: '20px' }}>
                    <p style={{ fontSize: '15px', fontWeight: 700, color: '#92400e', marginBottom: '12px' }}>
                        📬 You have {pendingRequests.length} pending request(s)
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {pendingRequests.map(r => {
                            const lines = r.message?.split('\n') || []
                            const buyerName = lines.find(l => l.includes('Name:'))?.split('Name:')[1]?.trim() || 'Student'
                            const buyerRoll = lines.find(l => l.includes('Roll No:'))?.split('Roll No:')[1]?.trim() || ''
                            const pickupPoint = lines.find(l => l.includes('Pickup Point:'))?.split('Pickup Point:')[1]?.trim() || ''
                            const itemName = lines.find(l => l.includes('Interested in:'))?.split('Interested in:')[1]?.trim()?.replace(/"/g, '') || ''

                            return (
                                <div key={r.id} style={{ background: 'white', borderRadius: '12px', padding: '16px', border: '1px solid #fef3c7' }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                                        <div style={{ flex: 1, minWidth: '200px' }}>
                                            <p style={{ fontSize: '15px', fontWeight: 600, color: '#1f2937', marginBottom: '8px' }}>🛒 {itemName || 'Item Request'}</p>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '13px' }}>
                                                <span style={{ color: '#6b7280' }}>👤 <strong>{buyerName}</strong></span>
                                                <span style={{ color: '#6b7280' }}>🎓 {buyerRoll}</span>
                                                <span style={{ color: '#6b7280', gridColumn: '1 / -1' }}>📍 Pickup: <strong>{pickupPoint}</strong></span>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                                            <button onClick={() => handleRequestAction(r.id, 'accepted')} style={{
                                                padding: '8px 16px', background: '#22c55e', color: 'white',
                                                borderRadius: '10px', fontSize: '13px', fontWeight: 600,
                                                border: 'none', cursor: 'pointer'
                                            }}>✓ Accept</button>
                                            <button onClick={() => handleRequestAction(r.id, 'rejected')} style={{
                                                padding: '8px 16px', background: '#fee2e2', color: '#dc2626',
                                                borderRadius: '10px', fontSize: '13px', fontWeight: 600,
                                                border: 'none', cursor: 'pointer'
                                            }}>✕ Reject</button>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Filters */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                    <input type="text" style={{ ...inputStyle, paddingLeft: '38px' }} placeholder="Search listings..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <select style={{ ...inputStyle, width: 'auto', flex: '1 1 130px' }} value={catFilter} onChange={e => setCatFilter(e.target.value)}>
                    <option value="">All Categories</option>
                    {CATEGORIES[tab].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select style={{ ...inputStyle, width: 'auto', flex: '1 1 130px' }} value={sortBy} onChange={e => setSortBy(e.target.value)}>
                    <option value="newest">Newest First</option>
                    <option value="price_low">Price: Low → High</option>
                    <option value="price_high">Price: High → Low</option>
                </select>
            </div>

            {/* Listings Grid */}
            {loading ? <ListSkeleton rows={4} /> : filtered.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))', gap: '18px' }}>
                    {filtered.map(listing => {
                        const isMine = listing.user_id === user?.id
                        const requested = isListingRequested(listing.id)
                        const firstImg = getFirstImage(listing.images)
                        const imageCount = parseImages(listing.images).length
                        const isSold = listing.status === 'sold'

                        return (
                            <div
                                key={listing.id}
                                onClick={() => { setSelectedListing(listing); setActiveGalleryIdx(0) }}
                                className="glass-card"
                                style={{
                                    ...card,
                                    overflow: 'hidden',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    opacity: isSold ? 0.8 : 1,
                                    border: isMine ? '1.5px solid #86efac' : card.border
                                }}
                            >
                                <div style={{
                                    height: '188px',
                                    background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    overflow: 'hidden', position: 'relative'
                                }}>
                                    {firstImg ? (
                                        <img src={firstImg} alt={listing.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                        <div style={{ textAlign: 'center', color: '#6ee7b7' }}>
                                            <ShoppingBag size={36} style={{ margin: '0 auto 6px' }} />
                                            <span style={{ fontSize: '11px', color: '#059669', fontWeight: 500 }}>No photo</span>
                                        </div>
                                    )}

                                    {/* Top-left ownership / status badges */}
                                    <div style={{ position: 'absolute', top: '10px', left: '10px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                        {isMine && (
                                            <span style={{
                                                padding: '4px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700,
                                                background: 'rgba(21,128,61,0.92)', color: 'white',
                                                boxShadow: '0 2px 8px rgba(0,0,0,0.15)', display: 'inline-flex', alignItems: 'center', gap: '4px'
                                            }}>
                                                <UserCheck size={11} /> Your Listing
                                            </span>
                                        )}
                                        {isSold && (
                                            <span style={{
                                                padding: '4px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700,
                                                background: 'rgba(31,41,55,0.88)', color: 'white'
                                            }}>Sold</span>
                                        )}
                                    </div>

                                    {/* Top-right requested / photo count */}
                                    <div style={{ position: 'absolute', top: '10px', right: '10px', display: 'flex', gap: '6px' }}>
                                        {imageCount > 1 && (
                                            <span style={{
                                                padding: '4px 8px', borderRadius: '8px', fontSize: '11px', fontWeight: 600,
                                                background: 'rgba(0,0,0,0.6)', color: 'white'
                                            }}>📷 {imageCount}</span>
                                        )}
                                        {requested && !isSold && (
                                            <span style={{
                                                padding: '4px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 700,
                                                background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a'
                                            }}>⏳ Requested</span>
                                        )}
                                    </div>
                                </div>

                                <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                                        <h3 style={{ fontWeight: 700, fontSize: '15px', color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {listing.title}
                                        </h3>
                                        <span style={priceTagStyle(listing.price_type)}>
                                            {listing.price_type === 'free' ? 'Free' : listing.price_type === 'swap' ? 'Swap' : `₹${listing.price_amount}`}
                                        </span>
                                    </div>

                                    <p style={{
                                        fontSize: '13px', color: '#6b7280',
                                        overflow: 'hidden', textOverflow: 'ellipsis',
                                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                                        minHeight: '38px'
                                    }}>
                                        {listing.description || 'No description added.'}
                                    </p>

                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: '#6b7280', marginTop: 'auto', paddingTop: '6px', borderTop: '1px solid #f3f4f6' }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Tag size={12} color="#16a34a" /> {listing.category} · {listing.condition}
                                        </span>
                                        <span style={{ fontWeight: 600, color: isMine ? '#15803d' : '#4b5563' }}>
                                            {isMine ? 'You' : (listing.profiles?.name || 'Student')}
                                        </span>
                                    </div>

                                    {/* Owner quick actions */}
                                    {isMine && (
                                        <div
                                            onClick={e => e.stopPropagation()}
                                            style={{ display: 'flex', gap: '8px', paddingTop: '8px' }}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(listing)}
                                                style={{
                                                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                                                    padding: '8px 10px', borderRadius: '10px', fontSize: '12px', fontWeight: 600,
                                                    background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0', cursor: 'pointer'
                                                }}
                                            >
                                                <Pencil size={13} /> Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleToggleStatus(listing)}
                                                style={{
                                                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                                                    padding: '8px 10px', borderRadius: '10px', fontSize: '12px', fontWeight: 600,
                                                    background: isSold ? '#eff6ff' : '#fffbeb',
                                                    color: isSold ? '#1d4ed8' : '#b45309',
                                                    border: `1px solid ${isSold ? '#bfdbfe' : '#fde68a'}`,
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                {isSold ? <RotateCcw size={13} /> : <CheckCircle size={13} />}
                                                {isSold ? 'Relist' : 'Mark Sold'}
                                            </button>
                                            <button
                                                type="button"
                                                disabled={deletingId === listing.id}
                                                onClick={() => handleDeleteListing(listing)}
                                                title="Delete listing"
                                                style={{
                                                    padding: '8px 10px', borderRadius: '10px', fontSize: '12px', fontWeight: 600,
                                                    background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', cursor: 'pointer'
                                                }}
                                            >
                                                {deletingId === listing.id ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Trash2 size={13} />}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            ) : (
                <div style={{ ...card, textAlign: 'center', padding: '56px 24px', color: '#6b7280' }}>
                    <ShoppingBag size={42} style={{ margin: '0 auto 12px', color: '#86efac' }} />
                    <p style={{ fontWeight: 600, fontSize: '16px', color: '#374151' }}>
                        {scope === 'mine' ? "You haven't created any listings in this category yet." : 'No listings found.'}
                    </p>
                    <p style={{ fontSize: '13px', color: '#9ca3af', marginTop: '4px', marginBottom: '16px' }}>
                        {scope === 'mine' ? 'List an item to swap or sell on campus!' : 'Try adjusting your filters or create the first listing.'}
                    </p>
                    <button onClick={openCreateModal} style={{ ...btnGreen, width: 'auto', display: 'inline-flex', padding: '10px 20px' }}>
                        <Plus size={16} /> Create Listing
                    </button>
                </div>
            )}

            {/* Listing Detail Modal */}
            <Modal isOpen={!!selectedListing} onClose={() => setSelectedListing(null)} title="Listing Details" size="lg">
                {selectedListing && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {selectedGallery.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <img
                                    src={selectedGallery[activeGalleryIdx] || selectedGallery[0]}
                                    alt={selectedListing.title}
                                    style={{ width: '100%', height: '240px', objectFit: 'cover', borderRadius: '14px', border: '1px solid #e5e7eb' }}
                                />
                                {selectedGallery.length > 1 && (
                                    <div style={{ display: 'flex', gap: '8px', overflowX: 'auto' }}>
                                        {selectedGallery.map((imgUrl, idx) => (
                                            <img
                                                key={idx}
                                                src={imgUrl}
                                                alt=""
                                                onClick={() => setActiveGalleryIdx(idx)}
                                                style={{
                                                    width: '64px', height: '64px', objectFit: 'cover', borderRadius: '10px', cursor: 'pointer',
                                                    border: activeGalleryIdx === idx ? '2.5px solid #16a34a' : '1.5px solid #e5e7eb',
                                                    opacity: activeGalleryIdx === idx ? 1 : 0.7
                                                }}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                            <h2 style={{ fontSize: '20px', fontWeight: 700 }}>{selectedListing.title}</h2>
                            <div style={{ display: 'flex', gap: '6px' }}>
                                {selectedListing.user_id === user?.id && (
                                    <span style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, background: '#dcfce7', color: '#166534' }}>
                                        Your Listing
                                    </span>
                                )}
                                <span style={priceTagStyle(selectedListing.price_type)}>
                                    {selectedListing.price_type === 'free' ? 'Free' : selectedListing.price_type === 'swap' ? 'Swap Only' : `₹${selectedListing.price_amount}`}
                                </span>
                            </div>
                        </div>

                        <p style={{ color: '#4b5563', lineHeight: 1.6 }}>{selectedListing.description}</p>

                        <div className="mobile-stack-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '14px' }}>
                            {[
                                { label: 'Category', val: selectedListing.category },
                                { label: 'Condition', val: selectedListing.condition },
                                { label: 'Status', val: (selectedListing.status || 'active').toUpperCase() },
                                { label: 'Seller', val: selectedListing.user_id === user?.id ? `${profile?.name || 'You'} (You)` : (selectedListing.profiles?.name || 'Campus Student') },
                            ].map((item, i) => (
                                <div key={i} style={{ padding: '12px', background: '#f9fafb', borderRadius: '12px' }}>
                                    <span style={{ color: '#9ca3af', fontSize: '12px' }}>{item.label}</span>
                                    <p style={{ fontWeight: 600, color: '#1f2937' }}>{item.val}</p>
                                </div>
                            ))}
                        </div>

                        {(selectedListing.seller_roll_no || selectedListing.seller_phone || selectedListing.pickup_point) && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', fontSize: '14px' }}>
                                {selectedListing.seller_roll_no && (
                                    <div style={{ padding: '12px', background: '#f0f9ff', borderRadius: '12px' }}>
                                        <span style={{ color: '#0284c7', fontSize: '12px' }}>Seller Roll No</span>
                                        <p style={{ fontWeight: 600, color: '#0369a1' }}>{selectedListing.seller_roll_no}</p>
                                    </div>
                                )}
                                {selectedListing.seller_phone && (
                                    <div style={{ padding: '12px', background: '#f0f9ff', borderRadius: '12px' }}>
                                        <span style={{ color: '#0284c7', fontSize: '12px' }}>Seller Phone</span>
                                        <p style={{ fontWeight: 600, color: '#0369a1' }}>{selectedListing.seller_phone}</p>
                                    </div>
                                )}
                                {selectedListing.pickup_point && (
                                    <div style={{ padding: '12px', background: '#f0fdf4', borderRadius: '12px' }}>
                                        <span style={{ color: '#16a34a', fontSize: '12px' }}>Preferred Pickup</span>
                                        <p style={{ fontWeight: 600, color: '#166534' }}>{selectedListing.pickup_point}</p>
                                    </div>
                                )}
                            </div>
                        )}

                        <div style={{ padding: '12px', background: '#ecfdf5', borderRadius: '12px', fontSize: '14px', border: '1px solid #bbf7d0' }}>
                            <p style={{ color: '#166534', fontWeight: 600 }}>🤝 In-Campus Handover · Cash / Swap on Meetup</p>
                            <p style={{ color: '#15803d', fontSize: '12px', marginTop: '2px' }}>Meet safely at an official campus pickup point.</p>
                        </div>

                        {selectedListing.user_id === user?.id ? (
                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                <button type="button" onClick={() => openEditModal(selectedListing)} style={{ ...btnGreen, flex: 1 }}>
                                    <Pencil size={16} /> Edit Listing
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleToggleStatus(selectedListing)}
                                    style={{
                                        padding: '12px 18px', borderRadius: '12px', fontSize: '14px', fontWeight: 600,
                                        background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a', cursor: 'pointer',
                                        display: 'flex', alignItems: 'center', gap: '6px'
                                    }}
                                >
                                    {selectedListing.status === 'sold' ? <RotateCcw size={16} /> : <CheckCircle size={16} />}
                                    {selectedListing.status === 'sold' ? 'Reactivate' : 'Mark Sold'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteListing(selectedListing)}
                                    style={{
                                        padding: '12px 18px', borderRadius: '12px', fontSize: '14px', fontWeight: 600,
                                        background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', cursor: 'pointer',
                                        display: 'flex', alignItems: 'center', gap: '6px'
                                    }}
                                >
                                    <Trash2 size={16} /> Delete
                                </button>
                            </div>
                        ) : selectedListing.status === 'sold' ? (
                            <div style={{ padding: '14px', borderRadius: '12px', background: '#f3f4f6', color: '#4b5563', textAlign: 'center', fontWeight: 600 }}>
                                This item has already been sold / swapped
                            </div>
                        ) : isListingRequested(selectedListing.id) ? (
                            <div style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                padding: '14px', borderRadius: '12px', fontSize: '14px', fontWeight: 600,
                                background: '#fef3c7', color: '#d97706', border: '1px solid #fde68a'
                            }}>
                                ⏳ This item has already been requested
                            </div>
                        ) : (
                            <button onClick={() => { openRequestModal(selectedListing); setSelectedListing(null) }} style={btnGreen}>
                                <MessageCircle size={16} />
                                {(selectedListing.price_type === 'custom' || selectedListing.price_type === 'minimal') ? 'Buy This Item' : 'Request This Item'}
                            </button>
                        )}
                    </div>
                )}
            </Modal>

            {/* Buyer Request Modal */}
            <Modal isOpen={!!requestModal} onClose={() => setRequestModal(null)} title={(requestModal?.price_type === 'custom' || requestModal?.price_type === 'minimal') ? 'Buy Item' : 'Request Item'} size="sm">
                {requestModal && (
                    <form onSubmit={handleRequest} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ padding: '16px', background: '#f0fdf4', borderRadius: '12px', border: '1px solid #bbf7d0' }}>
                            <h3 style={{ fontWeight: 600, fontSize: '16px', color: '#166534' }}>{requestModal.title}</h3>
                            <p style={{ fontSize: '13px', color: '#15803d', marginTop: '4px' }}>
                                {requestModal.price_type === 'free' ? 'Free' : requestModal.price_type === 'swap' ? 'Swap Only' : `₹${requestModal.price_amount}`}
                            </p>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '4px' }}>Full Name *</label>
                            <input style={inputStyle} placeholder="Enter your name" value={buyerForm.name}
                                onChange={e => setBuyerForm(p => ({ ...p, name: e.target.value }))} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '4px' }}>Roll Number *</label>
                            <input style={inputStyle} placeholder="Enter your roll number" value={buyerForm.rollNo}
                                onChange={e => setBuyerForm(p => ({ ...p, rollNo: e.target.value }))} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '4px' }}>Pickup Point *</label>
                            <select style={inputStyle} value={buyerForm.pickupPoint}
                                onChange={e => setBuyerForm(p => ({ ...p, pickupPoint: e.target.value }))}>
                                <option value="">Select campus location...</option>
                                {CAMPUS_LOCATIONS.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                            </select>
                        </div>

                        <button type="submit" disabled={requesting} style={{ ...btnGreen, opacity: requesting ? 0.7 : 1 }}>
                            {requesting ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <ArrowRight size={16} />}
                            {requesting ? 'Sending...' : 'Send Request'}
                        </button>
                    </form>
                )}
            </Modal>

            {/* Create / Edit Listing Modal */}
            <Modal isOpen={showModal} onClose={closeFormModal} title={editingListing ? 'Edit Listing' : 'Create Listing'} size="lg">
                <form onSubmit={handleSaveListing} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {editingListing && (
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Section</label>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                {[
                                    { key: 'exchange', label: 'Student Exchange' },
                                    { key: 'craft', label: 'Waste-to-Craft' }
                                ].map(opt => (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setForm(p => ({ ...p, type: opt.key, category: '' }))}
                                        style={{
                                            flex: 1, padding: '8px 12px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                                            border: `1.5px solid ${form.type === opt.key ? '#22c55e' : '#e5e7eb'}`,
                                            background: form.type === opt.key ? '#f0fdf4' : 'white',
                                            color: form.type === opt.key ? '#15803d' : '#6b7280'
                                        }}
                                    >{opt.label}</button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Title *</label>
                        <input style={inputStyle} placeholder="What are you listing?" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} />
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Description</label>
                        <textarea style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }} placeholder="Describe your item, dimensions, condition, or what you'd like to swap for..." value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
                    </div>
                    <div className="mobile-stack-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Category *</label>
                            <select style={inputStyle} value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                                <option value="">Select...</option>
                                {(CATEGORIES[form.type] || CATEGORIES[tab]).map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Condition</label>
                            <select style={inputStyle} value={form.condition} onChange={e => setForm(p => ({ ...p, condition: e.target.value }))}>
                                {CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="mobile-stack-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Your Roll No *</label>
                            <input style={inputStyle} placeholder="E.g., ECO2026" value={form.sellerRollNo} onChange={e => setForm(p => ({ ...p, sellerRollNo: e.target.value }))} required />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Your Phone (Optional)</label>
                            <input type="tel" style={inputStyle} placeholder="For faster pickup coordination" value={form.sellerPhone} onChange={e => setForm(p => ({ ...p, sellerPhone: e.target.value }))} />
                        </div>
                    </div>
                    <div className="mobile-stack-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Price Type</label>
                            <select style={inputStyle} value={form.priceType} onChange={e => setForm(p => ({ ...p, priceType: e.target.value }))}>
                                <option value="free">Free</option>
                                <option value="swap">Swap</option>
                                <option value="minimal">Minimal Cost</option>
                                <option value="custom">Set Price</option>
                            </select>
                        </div>
                        {(form.priceType === 'minimal' || form.priceType === 'custom') ? (
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Price (₹)</label>
                                <input type="number" style={inputStyle} value={form.priceAmount} onChange={e => setForm(p => ({ ...p, priceAmount: e.target.value }))} min="0" />
                            </div>
                        ) : (
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Preferred Pickup Point</label>
                                <select style={inputStyle} value={form.pickupPoint} onChange={e => setForm(p => ({ ...p, pickupPoint: e.target.value }))}>
                                    <option value="">Any campus location</option>
                                    {CAMPUS_LOCATIONS.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                                </select>
                            </div>
                        )}
                    </div>

                    {/* Image Uploader with Previews */}
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <label style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>
                                Photos ({totalSelectedImages}/4)
                            </label>
                            <span style={{ fontSize: '12px', color: '#9ca3af' }}>JPG, PNG, WEBP up to 10MB</span>
                        </div>

                        {(form.existingImages.length > 0 || newFiles.length > 0) && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: '10px', marginBottom: '12px' }}>
                                {form.existingImages.map((url, idx) => (
                                    <div key={`existing-${idx}`} style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', border: '1.5px solid #bbf7d0', height: '82px' }}>
                                        <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        <button
                                            type="button"
                                            onClick={() => removeExistingImage(idx)}
                                            style={{
                                                position: 'absolute', top: '4px', right: '4px', width: '22px', height: '22px',
                                                borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.65)',
                                                color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                                            }}
                                        ><X size={12} /></button>
                                    </div>
                                ))}
                                {newFiles.map((item, idx) => (
                                    <div key={`new-${idx}`} style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', border: '1.5px solid #86efac', height: '82px' }}>
                                        <img src={item.preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        <button
                                            type="button"
                                            onClick={() => removeNewFile(idx)}
                                            style={{
                                                position: 'absolute', top: '4px', right: '4px', width: '22px', height: '22px',
                                                borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.65)',
                                                color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                                            }}
                                        ><X size={12} /></button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {totalSelectedImages < 4 && (
                            <label
                                onDragOver={e => e.preventDefault()}
                                onDrop={e => {
                                    e.preventDefault()
                                    handleSelectImages(e.dataTransfer.files)
                                }}
                                style={{
                                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                    gap: '6px', padding: '20px', borderRadius: '14px',
                                    border: '2px dashed #86efac', background: '#f0fdf4',
                                    cursor: 'pointer', textAlign: 'center'
                                }}
                            >
                                <div style={{
                                    width: '40px', height: '40px', borderRadius: '10px',
                                    background: 'white', border: '1px solid #bbf7d0',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                                }}>
                                    <Upload size={18} color="#065f46" />
                                </div>
                                <span style={{ fontSize: '13px', fontWeight: 600, color: '#166534' }}>
                                    Click to choose photos or drag & drop
                                </span>
                                <span style={{ fontSize: '11px', color: '#6b7280' }}>
                                    Add up to {4 - totalSelectedImages} more image{4 - totalSelectedImages > 1 ? 's' : ''}
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    style={{ display: 'none' }}
                                    onChange={e => {
                                        handleSelectImages(e.target.files)
                                        e.target.value = ''
                                    }}
                                />
                            </label>
                        )}
                    </div>

                    <button type="submit" disabled={saving} style={btnGreen}>
                        {saving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : (editingListing ? <CheckCircle size={16} /> : <Plus size={16} />)}
                        {saving ? 'Saving...' : (editingListing ? 'Save Changes' : 'Create Listing')}
                    </button>
                </form>
            </Modal>

            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
    )
}
