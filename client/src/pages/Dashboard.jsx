import { useState } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import DashboardHome from '../components/dashboard/DashboardHome'
import DealsView from '../components/dashboard/DealsView'
import InvestmentsView from '../components/dashboard/InvestmentsView'
import UsersView from '../components/dashboard/UsersView'
import SessionsView from '../components/dashboard/SessionsView'
import ClientDashboard from '../components/dashboard/ClientDashboard'
import WalletView from '../components/dashboard/WalletView'
import './Dashboard.css'

const ADMIN_NAV = [
    { path: '/dashboard', label: 'Resumen', icon: '📊', exact: true },
    { path: '/dashboard/deals', label: 'Deals', icon: '📦' },
    { path: '/dashboard/investments', label: 'Inversiones', icon: '💳' },
    { path: '/dashboard/users', label: 'Usuarios', icon: '👤' },
    { path: '/dashboard/sessions', label: 'Sesiones', icon: '🔐' },
    { path: '/dashboard/wallet', label: 'Billetera', icon: '👛' },
    { path: '/dashboard/portfolio', label: 'Mi Portafolio', icon: '💰' },
]

const CLIENT_NAV = [
    { path: '/dashboard', label: 'Mi Portafolio', icon: '💰', exact: true },
    { path: '/dashboard/wallet', label: 'Billetera', icon: '👛' },
    { path: '/dashboard/deals', label: 'Deals', icon: '📦' },
]

export default function Dashboard() {
    const { user } = useAuth()
    const location = useLocation()
    const [sidebarOpen, setSidebarOpen] = useState(true)

    const navItems = user?.role === 'admin' ? ADMIN_NAV : CLIENT_NAV

    return (
        <div className={`dashboard ${sidebarOpen ? '' : 'sidebar-collapsed'}`}>
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-header">
                    <Link to="/" className="sidebar-brand">
                        <span className="gradient-text">Alpha</span>Bit
                    </Link>
                    <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
                        {sidebarOpen ? '◀' : '▶'}
                    </button>
                </div>
                <nav className="sidebar-nav">
                    {navItems.map(item => {
                        const isActive = item.exact
                            ? location.pathname === item.path
                            : location.pathname.startsWith(item.path) && item.path !== '/dashboard'
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`sidebar-link ${isActive ? 'active' : ''}`}
                            >
                                <span className="sidebar-icon">{item.icon}</span>
                                <span className="sidebar-label">{item.label}</span>
                            </Link>
                        )
                    })}
                </nav>
                <div className="sidebar-footer">
                    <Link to="/" className="sidebar-link">
                        <span className="sidebar-icon">🏠</span>
                        <span className="sidebar-label">Volver al sitio</span>
                    </Link>
                </div>
            </aside>

            {/* Main Content */}
            <main className="dashboard-main">
                <Routes>
                    {user?.role === 'admin' ? (
                        <>
                            <Route index element={<DashboardHome />} />
                            <Route path="deals" element={<DealsView />} />
                            <Route path="investments" element={<InvestmentsView />} />
                            <Route path="users" element={<UsersView />} />
                            <Route path="sessions" element={<SessionsView />} />
                            <Route path="wallet" element={<WalletView />} />
                            <Route path="portfolio" element={<ClientDashboard />} />
                        </>
                    ) : (
                        <>
                            <Route index element={<ClientDashboard />} />
                            <Route path="wallet" element={<WalletView />} />
                            <Route path="deals" element={<DealsView />} />
                        </>
                    )}
                </Routes>
            </main>
        </div>
    )
}
