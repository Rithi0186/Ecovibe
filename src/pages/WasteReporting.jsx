import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../components/Toast'
import { db } from '../lib/db'
import {
    Trash2, AlertTriangle, Camera, Loader2, Send, History,
    X, Info, Clock, Check, Wifi, FlaskConical, Upload, Image as ImageIcon
} from 'lucide-react'
import Modal from '../components/Modal'

const card = {
    background: '#ffffff',
    border: '1px solid #e2e8e4',
    borderRadius: '20px',
    boxShadow: '0 4px 20px rgba(11, 41, 32, 0.04)'
}
const inputStyle = {
    width: '100%', padding: '11px 14px', border: '1.5px solid #dbe5df',
    borderRadius: '12px', fontSize: '14px', fontFamily: 'Poppins, sans-serif',
    outline: 'none', background: 'white', boxSizing: 'border-box'
}
const btnGreen = {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
    padding: '12px 24px', borderRadius: '12px', fontSize: '14px', fontWeight: 600,
    border: 'none', cursor: 'pointer', width: '100%',
    background: 'linear-gradient(135deg, #059669, #065f46)',
    color: 'white', boxShadow: '0 6px 16px rgba(5,150,105,0.24)'
}

export default function WasteReporting() {
    const { user } = useAuth()
    const toast = useToast()
    const [tab, setTab] = useState('report')
    const [reports, setReports] = useState([])
    const [loading, setLoading] = useState(false)
    const [previewReport, setPreviewReport] = useState(null)
    const fileInputRef = useRef(null)
    const cameraInputRef = useRef(null)

    const [form, setForm] = useState({
        type: 'waste',
        location: '',
        equipment: '',
        description: '',
        photo: null
    })
    const [photoPreview, setPhotoPreview] = useState(null)

    const LOCATIONS = [
        'Main Canteen', 'Library Corridor', 'Admin Gate', 'Hostel A Block',
        'Hostel B Block', 'Sports Complex', 'Auditorium', 'CS Lab Entrance',
        'Physics Lab', 'Chemistry Lab', 'Biology Lab', 'Mechanical Workshop'
    ]

    const EQUIPMENTS = [
        'Microscope', 'Centrifuge', 'Bunsen Burner', 'Spectrophotometer',
        'Oscilloscope', 'Multimeter', '3D Printer', 'CNC Machine', 'Vernier Caliper'
    ]

    useEffect(() => {
        if (user?.id) loadReports()
    }, [user?.id])

    async function loadReports() {
        try {
            const data = await db.query('waste_reports', { user_id: user.id })
            setReports((data || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)))
        } catch (err) {
            console.error(err)
        }
    }

    function applyPhotoFile(file) {
        if (!file) return
        if (!file.type.startsWith('image/')) {
            toast.warning('Please select a valid image file (JPG, PNG, WEBP)')
            return
        }
        if (file.size > 15 * 1024 * 1024) {
            toast.warning('Image must be under 15MB')
            return
        }
        setForm(p => ({ ...p, photo: file }))
        const reader = new FileReader()
        reader.onload = (ev) => setPhotoPreview(ev.target.result)
        reader.readAsDataURL(file)
    }

    function handlePhoto(e) {
        const file = e.target.files?.[0]
        if (file) applyPhotoFile(file)
        e.target.value = ''
    }

    function clearPhoto(e) {
        e?.stopPropagation()
        setPhotoPreview(null)
        setForm(p => ({ ...p, photo: null }))
    }

    async function handleSubmit(e) {
        e.preventDefault()
        if (!form.location) {
            toast.warning('Please select a location')
            return
        }
        if (form.type === 'lab' && !form.equipment) {
            toast.warning('Please select the affected lab equipment')
            return
        }
        setLoading(true)

        try {
            let photoUrl = null
            if (form.photo) {
                const fileName = `${user.id}-${Date.now()}-${form.photo.name}`
                const uploaded = await db.upload('waste_reports_images', fileName, form.photo)
                photoUrl = uploaded?.url || null
                if (!photoUrl) {
                    toast.error('Photo upload failed — please try another image')
                    setLoading(false)
                    return
                }
            }

            const finalDescription = form.type === 'lab'
                ? `[Equipment: ${form.equipment}] ${form.description}`
                : form.description

            await db.insert('waste_reports', {
                user_id: user.id,
                type: form.type,
                location: form.location,
                equipment: form.type === 'lab' ? form.equipment : null,
                description: finalDescription,
                photo_url: photoUrl,
                status: 'pending'
            })

            toast.success('Report submitted! Campus staff notified.')
            setForm({ type: 'waste', location: '', equipment: '', description: '', photo: null })
            setPhotoPreview(null)
            await loadReports()
            setTab('history')
        } catch (err) {
            toast.error(err?.message || 'Failed to submit report')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            <div>
                <h1 style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'Poppins, sans-serif' }}>Complaints & Reports</h1>
                <p style={{ color: '#6b7280', marginTop: '4px', fontSize: '14px' }}>Help keep our campus clean, functional, and sustainable</p>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => setTab('report')} style={{
                    ...btnGreen, width: 'auto',
                    background: tab === 'report' ? 'linear-gradient(135deg, #22c55e, #15803d)' : 'white',
                    color: tab === 'report' ? 'white' : '#4b5563',
                    border: tab === 'report' ? 'none' : '1px solid #e5e7eb',
                    boxShadow: tab === 'report' ? '0 4px 12px rgba(34,197,94,0.28)' : 'none'
                }}>
                    <Trash2 size={16} /> New Report
                </button>
                <button onClick={() => setTab('history')} style={{
                    ...btnGreen, width: 'auto',
                    background: tab === 'history' ? 'linear-gradient(135deg, #22c55e, #15803d)' : 'white',
                    color: tab === 'history' ? 'white' : '#4b5563',
                    border: tab === 'history' ? 'none' : '1px solid #e5e7eb',
                    boxShadow: tab === 'history' ? '0 4px 12px rgba(34,197,94,0.28)' : 'none'
                }}>
                    <History size={16} /> My Reports ({reports.length})
                </button>
            </div>

            {tab === 'report' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '24px' }} className="report-grid">
                    <div style={{ ...card, padding: '24px' }}>
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#374151', marginBottom: '12px' }}>Report Type</label>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                                    {[
                                        { key: 'waste', label: 'Waste Issue' },
                                        { key: 'maintenance', label: 'Maintenance' },
                                        { key: 'wifi', label: 'WiFi Issue' },
                                        { key: 'lab', label: 'Lab Equipment' }
                                    ].map(item => (
                                        <button key={item.key} type="button" onClick={() => setForm(p => ({ ...p, type: item.key }))} style={{
                                            padding: '13px 12px', borderRadius: '12px',
                                            border: `1.5px solid ${form.type === item.key ? '#065f46' : '#e7eee9'}`,
                                            background: form.type === item.key ? '#065f46' : 'white',
                                            color: form.type === item.key ? '#ffffff' : '#334155',
                                            cursor: 'pointer', fontSize: '13px', fontWeight: 600, transition: 'all 0.2s'
                                        }}>
                                            {item.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>Location *</label>
                                <select style={inputStyle} value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))}>
                                    <option value="">Select location...</option>
                                    {LOCATIONS.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                                </select>
                            </div>

                            {form.type === 'lab' && (
                                <div>
                                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>Equipment *</label>
                                    <select style={inputStyle} value={form.equipment} onChange={e => setForm(p => ({ ...p, equipment: e.target.value }))}>
                                        <option value="">Select equipment...</option>
                                        {EQUIPMENTS.map(eq => <option key={eq} value={eq}>{eq}</option>)}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>Description (optional)</label>
                                <textarea style={{ ...inputStyle, minHeight: '100px', resize: 'vertical' }} placeholder="Add more details about the issue..." value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
                            </div>

                            <button type="submit" disabled={loading} style={btnGreen}>
                                {loading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={18} />}
                                {loading ? 'Submitting...' : 'Submit Report'}
                            </button>
                        </form>
                    </div>

                    {/* Photo Attachment Card */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div
                            style={{ ...card, padding: '24px', textAlign: 'center' }}
                            onDragOver={e => e.preventDefault()}
                            onDrop={e => {
                                e.preventDefault()
                                applyPhotoFile(e.dataTransfer.files?.[0])
                            }}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={handlePhoto}
                            />
                            <input
                                ref={cameraInputRef}
                                type="file"
                                accept="image/*"
                                capture="environment"
                                style={{ display: 'none' }}
                                onChange={handlePhoto}
                            />

                            {!photoPreview ? (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
                                    <div
                                        onClick={() => fileInputRef.current?.click()}
                                        style={{
                                            width: '100%', padding: '24px 16px', borderRadius: '16px',
                                            background: '#f0fdf4', border: '2px dashed #4ade80',
                                            cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px'
                                        }}
                                    >
                                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #bbf7d0' }}>
                                            <Upload size={22} color="#065f46" />
                                        </div>
                                        <div>
                                            <span style={{ fontSize: '15px', fontWeight: 700, color: '#166534' }}>Add Photo</span>
                                            <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '3px' }}>Click to upload or drag & drop an image</p>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            style={{
                                                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                                                padding: '10px', borderRadius: '10px', border: '1px solid #bbf7d0',
                                                background: 'white', color: '#15803d', fontSize: '13px', fontWeight: 600, cursor: 'pointer'
                                            }}
                                        >
                                            <ImageIcon size={15} /> Choose File
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => cameraInputRef.current?.click()}
                                            style={{
                                                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                                                padding: '10px', borderRadius: '10px', border: '1px solid #bbf7d0',
                                                background: '#f0fdf4', color: '#15803d', fontSize: '13px', fontWeight: 600, cursor: 'pointer'
                                            }}
                                        >
                                            <Camera size={15} /> Take Photo
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <div style={{ position: 'relative', borderRadius: '14px', overflow: 'hidden', border: '2px solid #86efac' }}>
                                        <img src={photoPreview} alt="Attached proof" style={{ width: '100%', height: '210px', objectFit: 'cover', display: 'block' }} />
                                        <button
                                            type="button"
                                            onClick={clearPhoto}
                                            style={{
                                                position: 'absolute', top: '10px', right: '10px',
                                                width: '30px', height: '30px', background: 'rgba(0,0,0,0.65)',
                                                color: 'white', border: 'none', borderRadius: '50%', cursor: 'pointer',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                                            }}
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: '#15803d', fontWeight: 600 }}>
                                        <span>Attached: {form.photo?.name}</span>
                                        <button type="button" onClick={() => fileInputRef.current?.click()} style={{ background: 'none', border: 'none', color: '#16a34a', fontWeight: 600, cursor: 'pointer', fontSize: '12px' }}>
                                            Change
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div style={{ ...card, padding: '20px', background: '#eff6ff', border: '1px solid #dbeafe' }}>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <Info size={18} color="#2563eb" style={{ flexShrink: 0, marginTop: '2px' }} />
                                <div>
                                    <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#1e40af' }}>How it works</h4>
                                    <p style={{ fontSize: '12px', color: '#1d4ed8', marginTop: '6px', lineHeight: 1.5 }}>
                                        Reports and attached photos are sent directly to campus facility management. You earn +20 EcoPoints when your report is resolved!
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div style={{ ...card, padding: '24px' }}>
                    {reports.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {reports.map((r, i) => (
                                <div key={r.id || i} style={{
                                    padding: '16px', background: 'white', borderRadius: '14px',
                                    border: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                    gap: '16px', flexWrap: 'wrap'
                                }}>
                                    <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flex: 1, minWidth: 0 }}>
                                        {r.photo_url ? (
                                            <img
                                                src={r.photo_url}
                                                alt="Report attachment"
                                                onClick={() => setPreviewReport(r)}
                                                style={{
                                                    width: '56px', height: '56px', borderRadius: '12px', objectFit: 'cover',
                                                    border: '1.5px solid #bbf7d0', cursor: 'pointer', flexShrink: 0
                                                }}
                                            />
                                        ) : (
                                            <div style={{
                                                width: '44px', height: '44px', borderRadius: '12px', flexShrink: 0,
                                                background: '#ecfdf5', color: '#065f46',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                                            }}>
                                                {r.type === 'waste' ? <Trash2 size={18} /> : r.type === 'wifi' ? <Wifi size={18} /> : r.type === 'lab' ? <FlaskConical size={18} /> : <AlertTriangle size={18} />}
                                            </div>
                                        )}
                                        <div>
                                            <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#1f2937' }}>
                                                {r.type === 'waste' ? 'Waste Issue' : r.type === 'wifi' ? 'WiFi Issue' : r.type === 'lab' ? 'Lab Equipment' : 'Maintenance / Other'}
                                            </h4>
                                            <p style={{ fontSize: '13px', color: '#6b7280' }}>
                                                {r.location} · {new Date(r.created_at).toLocaleDateString()}
                                            </p>
                                            {r.description && (
                                                <p style={{ fontSize: '12px', color: '#4b5563', marginTop: '4px' }}>{r.description}</p>
                                            )}
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        {r.photo_url && (
                                            <button
                                                type="button"
                                                onClick={() => setPreviewReport(r)}
                                                style={{
                                                    padding: '6px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 600,
                                                    background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0', cursor: 'pointer'
                                                }}
                                            >
                                                View Photo
                                            </button>
                                        )}
                                        <span style={{
                                            padding: '5px 12px', borderRadius: '100px', fontSize: '11px', fontWeight: 700,
                                            background: r.status === 'resolved' ? '#dcfce7' : r.status === 'dismissed' ? '#fef2f2' : '#fef3c7',
                                            color: r.status === 'resolved' ? '#166534' : r.status === 'dismissed' ? '#dc2626' : '#92400e',
                                            display: 'inline-flex', alignItems: 'center', gap: '4px'
                                        }}>
                                            {r.status === 'resolved' ? <Check size={12} /> : r.status === 'dismissed' ? <X size={12} /> : <Clock size={12} />}
                                            {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '48px 0', color: '#9ca3af' }}>
                            <History size={40} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
                            <p>You haven't reported any issues yet.</p>
                        </div>
                    )}
                </div>
            )}

            <Modal isOpen={!!previewReport} onClose={() => setPreviewReport(null)} title="Report Photo" size="md">
                {previewReport && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <img src={previewReport.photo_url} alt="Report" style={{ width: '100%', maxHeight: '420px', objectFit: 'contain', borderRadius: '12px', background: '#f9fafb' }} />
                        <p style={{ fontSize: '13px', color: '#4b5563' }}>
                            <strong>{previewReport.location}</strong> — {previewReport.description || 'No description'}
                        </p>
                    </div>
                )}
            </Modal>

            <style>{`
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                @media (max-width: 768px) {
                    .report-grid { grid-template-columns: 1fr !important; }
                }
            `}</style>
        </div>
    )
}
