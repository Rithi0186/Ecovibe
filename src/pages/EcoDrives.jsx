import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../components/Toast'
import { db } from '../lib/db'
import jsQR from 'jsqr'
import {
    Calendar, MapPin, Award, QrCode, ArrowRight, CheckCircle,
    Loader2, Camera, CameraOff, Upload, RefreshCw,
    Check, X, Zap
} from 'lucide-react'
import Modal from '../components/Modal'
import QRCardModal from '../components/QRCardModal'

const card = {
    background: '#ffffff',
    border: '1px solid #e2e8e4',
    borderRadius: '20px',
    boxShadow: '0 4px 20px rgba(11, 41, 32, 0.04)'
}

export default function EcoDrives() {
    const { user, profile, updateProfile } = useAuth()
    const toast = useToast()
    const [drives, setDrives] = useState([])
    const [myParticipation, setMyParticipation] = useState([])
    const [loading, setLoading] = useState(true)
    const [showScanner, setShowScanner] = useState(false)
    const [scannedDrive, setScannedDrive] = useState(null)
    const [manualCode, setManualCode] = useState('')
    const [driveQrModal, setDriveQrModal] = useState(null)

    // Camera state
    const [cameraStatus, setCameraStatus] = useState('idle') // idle | requesting | active | denied | unavailable
    const [cameraError, setCameraError] = useState('')
    const [facingMode, setFacingMode] = useState('environment')
    const videoRef = useRef(null)
    const canvasRef = useRef(null)
    const streamRef = useRef(null)
    const rafRef = useRef(null)
    const qrFileRef = useRef(null)

    useEffect(() => {
        loadData()
    }, [user?.id])

    const stopCamera = useCallback(() => {
        if (rafRef.current) {
            cancelAnimationFrame(rafRef.current)
            rafRef.current = null
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop())
            streamRef.current = null
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null
        }
    }, [])

    useEffect(() => {
        return () => stopCamera()
    }, [stopCamera])

    async function loadData() {
        setLoading(true)
        try {
            const [allDrives, participation] = await Promise.all([
                db.getAll('eco_drives').catch(() => []),
                user?.id ? db.query('drive_participation', { user_id: user.id }).catch(() => []) : []
            ])
            setDrives(allDrives || [])
            setMyParticipation(participation || [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    function matchDriveFromQrText(rawText) {
        if (!rawText) return null
        const text = String(rawText).trim()
        let parsedCode = text
        let parsedId = null

        if (text.startsWith('{')) {
            try {
                const obj = JSON.parse(text)
                parsedCode = obj.code || obj.driveCode || text
                parsedId = obj.driveId || obj.id || null
            } catch {
                // Plain text QR
            }
        } else if (text.startsWith('ECOVIBE-DRIVE:')) {
            parsedCode = text.replace('ECOVIBE-DRIVE:', '').trim()
        }

        return drives.find(d =>
            (parsedId && d.id === parsedId) ||
            (d.code && d.code.toLowerCase() === parsedCode.toLowerCase()) ||
            d.id.toLowerCase() === parsedCode.toLowerCase()
        ) || null
    }

    const handleDetectedQr = useCallback((rawText) => {
        const matched = matchDriveFromQrText(rawText)
        if (matched) {
            stopCamera()
            setCameraStatus('idle')
            setScannedDrive(matched)
            toast.success(`QR verified: ${matched.title}`)
            return true
        }
        return false
    }, [drives, stopCamera, toast])

    const startCamera = useCallback(async (requestedFacing = facingMode) => {
        stopCamera()
        setCameraError('')

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            setCameraStatus('unavailable')
            setCameraError('Camera API is unavailable in this browser context (requires HTTPS or localhost).')
            return
        }

        setCameraStatus('requesting')
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: requestedFacing },
                    width: { ideal: 640 },
                    height: { ideal: 640 }
                },
                audio: false
            })
            streamRef.current = stream
            setCameraStatus('active')

            // Wait for video element mount
            requestAnimationFrame(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream
                    videoRef.current.setAttribute('playsinline', 'true')
                    videoRef.current.play().catch(() => {})
                }
            })
        } catch (err) {
            const name = err?.name || ''
            if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
                setCameraStatus('denied')
                setCameraError('Camera permission was blocked. Allow camera access in your browser address bar and click Retry.')
            } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
                setCameraStatus('unavailable')
                setCameraError('No camera was detected on this device. Use "Scan QR Image" or enter the drive code below.')
            } else {
                setCameraStatus('unavailable')
                setCameraError(err?.message || 'Could not start camera.')
            }
        }
    }, [facingMode, stopCamera])

    // Continuous QR frame scan loop while camera is active
    useEffect(() => {
        if (cameraStatus !== 'active' || !showScanner || scannedDrive) return

        let cancelled = false
        let lastUnknownToast = 0

        const tick = () => {
            if (cancelled) return
            const video = videoRef.current
            const canvas = canvasRef.current

            if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
                const width = video.videoWidth || 480
                const height = video.videoHeight || 480
                if (width > 0 && height > 0) {
                    canvas.width = width
                    canvas.height = height
                    const ctx = canvas.getContext('2d', { willReadFrequently: true })
                    if (ctx) {
                        ctx.drawImage(video, 0, 0, width, height)
                        const imageData = ctx.getImageData(0, 0, width, height)
                        const code = jsQR(imageData.data, imageData.width, imageData.height, {
                            inversionAttempts: 'dontInvert'
                        })
                        if (code?.data) {
                            const matched = handleDetectedQr(code.data)
                            if (matched) return
                            const now = Date.now()
                            if (now - lastUnknownToast > 2500) {
                                lastUnknownToast = now
                                toast.warning(`Unrecognized QR code: "${code.data.slice(0, 32)}"`)
                            }
                        }
                    }
                }
            }
            rafRef.current = requestAnimationFrame(tick)
        }

        rafRef.current = requestAnimationFrame(tick)
        return () => {
            cancelled = true
            if (rafRef.current) cancelAnimationFrame(rafRef.current)
        }
    }, [cameraStatus, showScanner, scannedDrive, handleDetectedQr, toast])

    function openScannerModal() {
        setScannedDrive(null)
        setManualCode('')
        setShowScanner(true)
        startCamera(facingMode)
    }

    function closeScannerModal() {
        stopCamera()
        setCameraStatus('idle')
        setShowScanner(false)
        setScannedDrive(null)
    }

    function handleToggleCameraFacing() {
        const next = facingMode === 'environment' ? 'user' : 'environment'
        setFacingMode(next)
        startCamera(next)
    }

    function handleScanQrImage(e) {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return

        const reader = new FileReader()
        reader.onload = (ev) => {
            const img = new window.Image()
            img.onload = () => {
                const canvas = document.createElement('canvas')
                canvas.width = img.width
                canvas.height = img.height
                const ctx = canvas.getContext('2d')
                if (!ctx) return
                ctx.drawImage(img, 0, 0)
                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
                const decoded = jsQR(imgData.data, imgData.width, imgData.height)
                if (!decoded?.data) {
                    toast.error('No QR code detected in that image.')
                    return
                }
                if (!handleDetectedQr(decoded.data)) {
                    toast.error(`QR "${decoded.data}" does not match any active campus drive.`)
                }
            }
            img.src = ev.target.result
        }
        reader.readAsDataURL(file)
    }

    function handleCodeSubmit(e) {
        e?.preventDefault()
        if (!manualCode.trim()) return

        const drive = drives.find(d => d.code?.toLowerCase() === manualCode.trim().toLowerCase())
        if (!drive) {
            toast.error('Invalid drive code! Try e.g. CLEANUP26, PLANT100, or EWASTE26.')
            return
        }

        stopCamera()
        setCameraStatus('idle')
        setScannedDrive(drive)
        setManualCode('')
    }

    async function confirmJoin() {
        if (!scannedDrive) return

        const isJoined = myParticipation.some(p => p.drive_id === scannedDrive.id)
        if (isJoined) {
            toast.warning('You are already registered for this drive!')
            closeScannerModal()
            return
        }

        try {
            await db.insert('drive_participation', {
                user_id: user.id,
                drive_id: scannedDrive.id,
                joined_at: new Date().toISOString()
            })

            if (profile) {
                const newPoints = (profile.eco_points || 0) + (scannedDrive.points || 0)
                await updateProfile({ eco_points: newPoints })
            }

            toast.success(`You've joined "${scannedDrive.title}"! Earned +${scannedDrive.points} EcoPoints! 🌿`)
            closeScannerModal()
            await loadData()
        } catch {
            toast.error('Failed to join drive')
        }
    }

    const isParticipating = (driveId) => myParticipation.some(p => p.drive_id === driveId)

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'Poppins, sans-serif' }}>Eco Drives Participation</h1>
                    <p style={{ color: '#6b7280', marginTop: '4px', fontSize: '14px' }}>Join campus drives for tree plantation, cleanups, and e-waste recycling</p>
                </div>
                <button onClick={openScannerModal} style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '12px 22px', borderRadius: '12px', fontSize: '14px', fontWeight: 700,
                    border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
                    color: 'white', boxShadow: '0 6px 16px rgba(124,58,237,0.3)'
                }}>
                    <Camera size={18} /> Scan Campus QR
                </button>
            </div>

            {/* Upcoming Drives */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: '#9ca3af' }}>
                    <Loader2 size={28} color="#22c55e" style={{ animation: 'spin 1s linear infinite', margin: '0 auto' }} />
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
                    {drives.map((drive, i) => {
                        const joined = isParticipating(drive.id)
                        return (
                            <div key={drive.id || i} className="glass-card" style={{ ...card, padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                                <div style={{ padding: '24px', flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '14px' }}>
                                        <span style={{ padding: '6px 12px', borderRadius: '100px', background: '#dcfce7', color: '#166534', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                                            {drive.type || drive.category || 'Eco Drive'}
                                        </span>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#d97706', fontSize: '13px', fontWeight: 700 }}>
                                            <Zap size={14} fill="#f59e0b" color="#f59e0b" /> +{drive.points} pts
                                        </span>
                                    </div>
                                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>{drive.title}</h3>
                                    <p style={{ fontSize: '14px', color: '#6b7280', lineHeight: 1.6, marginBottom: '18px' }}>{drive.description}</p>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: '#4b5563' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <Calendar size={15} color="#16a34a" />
                                            <span>{new Date(drive.date).toLocaleDateString()}</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <MapPin size={15} color="#16a34a" />
                                            <span>{drive.location}</span>
                                        </div>
                                    </div>
                                </div>

                                <div style={{ padding: '14px 20px', background: joined ? '#f0fdf4' : '#f9fafb', borderTop: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                                    <button
                                        type="button"
                                        onClick={() => setDriveQrModal(drive)}
                                        style={{
                                            display: 'flex', alignItems: 'center', gap: '5px',
                                            padding: '7px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 600,
                                            border: '1px solid #e5e7eb', background: 'white', color: '#4b5563', cursor: 'pointer'
                                        }}
                                    >
                                        <QrCode size={14} /> Drive QR
                                    </button>

                                    {joined ? (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#166534', fontSize: '13px', fontWeight: 700 }}>
                                            <CheckCircle size={17} /> Checked In
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={openScannerModal}
                                            style={{
                                                padding: '8px 16px', borderRadius: '9px', fontSize: '13px', fontWeight: 700,
                                                border: 'none', background: '#7c3aed', color: 'white', cursor: 'pointer',
                                                display: 'flex', alignItems: 'center', gap: '6px'
                                            }}
                                        >
                                            Scan to Join <ArrowRight size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Impact Highlights */}
            <div style={{ ...card, padding: '22px', background: '#ecfdf5', border: '1px solid #bbf7d0' }}>
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                    <Award size={24} color="#065f46" style={{ flexShrink: 0 }} />
                    <div>
                        <h4 style={{ fontSize: '16px', fontWeight: 700, color: '#166534' }}>Drive Your Impact</h4>
                        <p style={{ fontSize: '14px', color: '#15803d', marginTop: '4px' }}>
                            Scan the event QR code with your camera on-site to verify attendance and earn EcoPoints!
                        </p>
                    </div>
                </div>
            </div>

            {/* Live Camera QR Scanner Modal */}
            <Modal isOpen={showScanner} onClose={closeScannerModal} title="Scan Campus Drive QR" size="sm">
                {!scannedDrive ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px', padding: '6px 0' }}>
                        <div style={{
                            width: '100%', maxWidth: '280px', aspectRatio: '1 / 1',
                            border: '3px solid #7c3aed', borderRadius: '22px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            position: 'relative', overflow: 'hidden', background: '#111827'
                        }}>
                            {cameraStatus === 'active' ? (
                                <>
                                    <video
                                        ref={videoRef}
                                        muted
                                        playsInline
                                        autoPlay
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                    <div style={{
                                        position: 'absolute', inset: '18%',
                                        border: '2px dashed rgba(255,255,255,0.8)', borderRadius: '14px',
                                        pointerEvents: 'none'
                                    }} />
                                    <div style={{
                                        position: 'absolute', top: 0, width: '100%', height: '3px',
                                        background: 'rgba(167,139,250,0.9)', boxShadow: '0 0 14px rgba(167,139,250,0.9)',
                                        animation: 'scan 2s linear infinite'
                                    }} />
                                    <button
                                        type="button"
                                        onClick={handleToggleCameraFacing}
                                        title="Switch Camera"
                                        style={{
                                            position: 'absolute', bottom: '10px', right: '10px',
                                            padding: '6px 10px', borderRadius: '999px', border: 'none',
                                            background: 'rgba(0,0,0,0.65)', color: 'white', fontSize: '11px',
                                            fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px'
                                        }}
                                    >
                                        <RefreshCw size={12} /> Flip
                                    </button>
                                </>
                            ) : cameraStatus === 'requesting' ? (
                                <div style={{ textAlign: 'center', color: 'white', padding: '20px' }}>
                                    <Loader2 size={42} color="#a78bfa" style={{ animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
                                    <p style={{ fontSize: '13px', fontWeight: 600, color: '#e5e7eb' }}>Requesting camera access...</p>
                                    <p style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>Please click "Allow" when prompted by your browser</p>
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', color: 'white', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                                    <CameraOff size={38} color="#f87171" />
                                    <p style={{ fontSize: '13px', fontWeight: 600, color: '#f3f4f6' }}>
                                        {cameraStatus === 'denied' ? 'Camera Permission Needed' : 'Camera Unavailable'}
                                    </p>
                                    <p style={{ fontSize: '11px', color: '#d1d5db', lineHeight: 1.45 }}>
                                        {cameraError || 'Enable camera permission to scan QR codes.'}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => startCamera(facingMode)}
                                        style={{
                                            marginTop: '4px', padding: '8px 14px', borderRadius: '10px',
                                            border: 'none', background: '#7c3aed', color: 'white',
                                            fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                                            display: 'inline-flex', alignItems: 'center', gap: '6px'
                                        }}
                                    >
                                        <Camera size={14} /> Enable Camera
                                    </button>
                                </div>
                            )}
                            <canvas ref={canvasRef} style={{ display: 'none' }} />
                        </div>

                        <div style={{ textAlign: 'center' }}>
                            <p style={{ fontSize: '13px', color: '#4b5563' }}>
                                Point camera at an Eco Drive QR code, upload a QR image, or enter the drive code.
                            </p>
                        </div>

                        {/* Upload QR Image fallback */}
                        <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                            <input ref={qrFileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleScanQrImage} />
                            <button
                                type="button"
                                onClick={() => qrFileRef.current?.click()}
                                style={{
                                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                                    padding: '9px 12px', borderRadius: '10px', border: '1px solid #ddd6fe',
                                    background: '#f5f3ff', color: '#6d28d9', fontSize: '12px', fontWeight: 600, cursor: 'pointer'
                                }}
                            >
                                <Upload size={14} /> Scan QR Image
                            </button>
                            {cameraStatus !== 'active' && (
                                <button
                                    type="button"
                                    onClick={() => startCamera(facingMode)}
                                    style={{
                                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                                        padding: '9px 12px', borderRadius: '10px', border: '1px solid #bbf7d0',
                                        background: '#f0fdf4', color: '#15803d', fontSize: '12px', fontWeight: 600, cursor: 'pointer'
                                    }}
                                >
                                    <Camera size={14} /> Retry Camera
                                </button>
                            )}
                        </div>

                        <form onSubmit={handleCodeSubmit} style={{ display: 'flex', width: '100%', gap: '8px' }}>
                            <input
                                type="text"
                                placeholder="Or enter drive code (e.g. CLEANUP26)"
                                value={manualCode}
                                onChange={e => setManualCode(e.target.value)}
                                style={{ flex: 1, minWidth: 0, padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e5e7eb', outline: 'none', fontSize: '13px' }}
                            />
                            <button type="submit" style={{ padding: '10px 16px', borderRadius: '10px', background: '#7c3aed', color: 'white', border: 'none', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}>
                                Verify
                            </button>
                        </form>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div style={{ padding: '20px', background: '#f0fdf4', borderRadius: '16px', border: '2px solid #10b981', textAlign: 'center' }}>
                            <div style={{ width: '48px', height: '48px', background: '#10b981', color: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                                <Check size={28} />
                            </div>
                            <h3 style={{ fontWeight: 700, color: '#166534' }}>Drive Verified!</h3>
                            <p style={{ fontSize: '13px', color: '#15803d', marginTop: '4px' }}>Ready to join <strong>{scannedDrive.title}</strong>?</p>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f3f4f6', paddingBottom: '8px' }}>
                                <span style={{ color: '#9ca3af', fontSize: '13px' }}>Location</span>
                                <span style={{ fontWeight: 600, color: '#1f2937', fontSize: '13px' }}>{scannedDrive.location}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f3f4f6', paddingBottom: '8px' }}>
                                <span style={{ color: '#9ca3af', fontSize: '13px' }}>Points Reward</span>
                                <span style={{ fontWeight: 700, color: '#f59e0b', fontSize: '13px' }}>+{scannedDrive.points} EcoPoints</span>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button onClick={confirmJoin} style={{
                                flex: 1, padding: '14px', borderRadius: '12px', border: 'none', background: '#10b981', color: 'white', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 12px rgba(16,185,129,0.3)'
                            }}>Register & Mark Present</button>
                            <button onClick={() => { setScannedDrive(null); startCamera(facingMode) }} style={{
                                padding: '14px', borderRadius: '12px', border: '1px solid #e5e7eb', background: 'white', color: '#6b7280', cursor: 'pointer'
                            }}><X size={20} /></button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Show Drive QR Modal */}
            <QRCardModal
                isOpen={!!driveQrModal}
                onClose={() => setDriveQrModal(null)}
                qrValue={driveQrModal ? `ECOVIBE-DRIVE:${driveQrModal.code || driveQrModal.id}` : ''}
                badge={`+${driveQrModal?.points || 0} EcoPoints`}
                title={`Scan to join ${driveQrModal?.title || 'Eco Drive'}`}
                subtitle={`Open the EcoVibe scanner and point your camera at this QR code to check in at ${driveQrModal?.location || 'the venue'}.`}
                code={driveQrModal?.code || driveQrModal?.id}
            />

            <style>{`
                @keyframes scan {
                    0% { top: 0; }
                    50% { top: 98%; }
                    100% { top: 0; }
                }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </div>
    )
}
