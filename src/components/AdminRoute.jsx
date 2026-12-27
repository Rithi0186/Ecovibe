import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function AdminRoute({ children }) {
    const { isAdminAuth, profile, loading } = useAuth()
    const location = useLocation()

    if (loading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f6faf7', color: '#065f46', fontFamily: 'Poppins, sans-serif' }}>
                Verifying admin access...
            </div>
        )
    }

    const isVerifiedAdmin = isAdminAuth && (profile?.role || '').toLowerCase() === 'admin'
    if (!isVerifiedAdmin) {
        return <Navigate to="/login" state={{ mode: 'admin', from: location }} replace />
    }

    return children
}
