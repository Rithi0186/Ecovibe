import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

export default function Layout() {
    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <div style={{ display: 'flex', flex: 1, paddingTop: '66px', width: '100%' }}>
                <Sidebar />
                <main style={{
                    flex: 1, padding: '26px 32px', marginLeft: '248px',
                    minHeight: 'calc(100vh - 66px)', overflowY: 'auto', minWidth: 0
                }}>
                    <div style={{ maxWidth: '1240px', margin: '0 auto', width: '100%' }}>
                        <Outlet />
                    </div>
                </main>
            </div>
            <style>{`
                @media (max-width: 1023px) {
                    main { margin-left: 0 !important; padding: 18px 16px 88px !important; }
                }
                @media (max-width: 480px) {
                    main { padding: 14px 12px 86px !important; }
                }
            `}</style>
        </div>
    )
}
