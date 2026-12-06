import { useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { X, Copy, Check, CheckCircle2 } from 'lucide-react'

/**
 * Sleek dark-surface QR card modal inspired by minimalist hardware/pass QR cards:
 * - Dark matte card (#141416) with subtle border
 * - Crisp rounded white QR square centered at the top
 * - Bold centered headline + muted description
 * - Full-width pill "Got it" button at the bottom
 */
export default function QRCardModal({
    isOpen,
    onClose,
    qrValue,
    title,
    subtitle,
    code,
    badge,
    isUsed = false,
    onCopyCode,
    copied = false,
    onMarkUsed
}) {
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }
        return () => { document.body.style.overflow = '' }
    }, [isOpen])

    if (!isOpen || !qrValue) return null

    return (
        <div
            style={{
                position: 'fixed', inset: 0, zIndex: 120,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '16px'
            }}
        >
            {/* Backdrop */}
            <div
                onClick={onClose}
                style={{
                    position: 'absolute', inset: 0,
                    background: 'rgba(5, 10, 8, 0.72)',
                    backdropFilter: 'blur(8px)'
                }}
            />

            {/* Dark QR Card */}
            <div
                style={{
                    position: 'relative',
                    width: '100%',
                    maxWidth: '370px',
                    background: '#141416',
                    borderRadius: '26px',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    boxShadow: '0 28px 60px rgba(0, 0, 0, 0.55)',
                    padding: '32px 24px 24px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    color: '#ffffff'
                }}
            >
                {/* Subtle close icon */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    style={{
                        position: 'absolute', top: '14px', right: '14px',
                        width: '30px', height: '30px', borderRadius: '999px',
                        background: 'rgba(255,255,255,0.06)', border: 'none',
                        color: '#a1a1aa', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                >
                    <X size={15} />
                </button>

                {/* Optional status/vendor badge */}
                {badge && (
                    <span style={{
                        marginBottom: '16px',
                        padding: '4px 12px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.4px',
                        background: isUsed ? 'rgba(161, 161, 170, 0.16)' : 'rgba(16, 185, 129, 0.18)',
                        color: isUsed ? '#a1a1aa' : '#6ee7b7',
                        border: `1px solid ${isUsed ? 'rgba(161,161,170,0.25)' : 'rgba(16,185,129,0.3)'}`
                    }}>
                        {badge}
                    </span>
                )}

                {/* Crisp rounded white QR tile */}
                <div style={{
                    background: '#ffffff',
                    borderRadius: '24px',
                    padding: '18px',
                    boxShadow: '0 12px 30px rgba(0, 0, 0, 0.35)',
                    opacity: isUsed ? 0.5 : 1,
                    marginBottom: '24px'
                }}>
                    <QRCodeSVG
                        value={qrValue}
                        size={196}
                        level="H"
                        bgColor="#ffffff"
                        fgColor="#09090b"
                    />
                </div>

                {/* Bold white title */}
                <h3 style={{
                    fontSize: '19px',
                    fontWeight: 700,
                    color: '#fafafa',
                    fontFamily: 'Poppins, sans-serif',
                    letterSpacing: '-0.02em',
                    margin: 0,
                    lineHeight: 1.3
                }}>
                    {title}
                </h3>

                {/* Muted gray subtitle */}
                {subtitle && (
                    <p style={{
                        fontSize: '13.5px',
                        color: '#a1a1aa',
                        marginTop: '8px',
                        lineHeight: 1.5,
                        maxWidth: '295px'
                    }}>
                        {subtitle}
                    </p>
                )}

                {/* Code pill + optional actions */}
                {code && (
                    <div style={{
                        marginTop: '14px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '6px 12px',
                        borderRadius: '999px',
                        background: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid rgba(255, 255, 255, 0.09)'
                    }}>
                        <span style={{
                            fontFamily: 'JetBrains Mono, monospace',
                            fontSize: '12px',
                            fontWeight: 600,
                            color: '#e4e4e7',
                            letterSpacing: '0.4px'
                        }}>
                            {code}
                        </span>
                        {onCopyCode && (
                            <button
                                type="button"
                                onClick={onCopyCode}
                                title="Copy code"
                                style={{
                                    background: 'none', border: 'none', padding: '2px',
                                    color: copied ? '#34d399' : '#a1a1aa', cursor: 'pointer',
                                    display: 'flex', alignItems: 'center'
                                }}
                            >
                                {copied ? <Check size={13} /> : <Copy size={13} />}
                            </button>
                        )}
                    </div>
                )}

                {/* Bottom actions */}
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '22px' }}>
                    {onMarkUsed && !isUsed && (
                        <button
                            type="button"
                            onClick={onMarkUsed}
                            style={{
                                width: '100%',
                                padding: '11px 16px',
                                borderRadius: '999px',
                                background: 'rgba(16, 185, 129, 0.16)',
                                border: '1px solid rgba(52, 211, 153, 0.3)',
                                color: '#6ee7b7',
                                fontSize: '13px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px'
                            }}
                        >
                            <CheckCircle2 size={15} /> Mark Used at Counter
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            width: '100%',
                            padding: '13px 20px',
                            borderRadius: '999px',
                            background: '#27272a',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            color: '#f4f4f5',
                            fontSize: '14px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'background 0.2s'
                        }}
                    >
                        Got it
                    </button>
                </div>
            </div>
        </div>
    )
}
