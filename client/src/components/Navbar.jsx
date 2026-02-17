import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false)
    const location = useLocation()
    const navigate = useNavigate()
    const { isAuthenticated, user, logout } = useAuth()
    const isDashboard = location.pathname.startsWith('/dashboard')
    const isLogin = location.pathname === '/login'

    // Don't show navbar on login page
    if (isLogin) return null

    return (
        <nav className="nav">
            <div className="nav-brand">
                <Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>
                    <span className="gradient-text">Alpha</span>Bit
                </Link>
            </div>
            <button
                className={`nav-hamburger ${menuOpen ? 'active' : ''}`}
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label="Menú"
            >
                <span></span>
                <span></span>
                <span></span>
            </button>
            <ul className={`nav-links ${menuOpen ? 'open' : ''}`}>
                {isDashboard ? (
                    <>
                        {user?.role === 'admin' ? (
                            <>
                                <li><Link to="/dashboard" onClick={() => setMenuOpen(false)}>📊 Resumen</Link></li>
                                <li><Link to="/dashboard/deals" onClick={() => setMenuOpen(false)}>📦 Deals</Link></li>
                                <li><Link to="/dashboard/investments" onClick={() => setMenuOpen(false)}>💳 Inversiones</Link></li>
                                <li><Link to="/dashboard/users" onClick={() => setMenuOpen(false)}>👤 Usuarios</Link></li>
                            </>
                        ) : (
                            <>
                                <li><Link to="/dashboard" onClick={() => setMenuOpen(false)}>💰 Mi Portafolio</Link></li>
                                <li><a href="/#deals" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>➕ Invertir</a></li>
                            </>
                        )}
                        <li><Link to="/" className="btn btn-secondary btn-sm" onClick={() => setMenuOpen(false)}>🏠 Inicio</Link></li>
                        {isAuthenticated && (
                            <li>
                                <button className="btn btn-danger btn-sm" onClick={() => { logout(); setMenuOpen(false); navigate('/') }}>
                                    🚪 Salir
                                </button>
                            </li>
                        )}
                    </>
                ) : (
                    <>
                        <li><a href="#deals" onClick={() => setMenuOpen(false)}>Oportunidades</a></li>
                        <li><a href="#como-funciona" onClick={() => setMenuOpen(false)}>¿Cómo Funciona?</a></li>
                        <li><a href="#contacto" onClick={() => setMenuOpen(false)}>Contacto</a></li>
                        {isAuthenticated ? (
                            <>
                                <li>
                                    <Link to="/dashboard" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>
                                        📊 Dashboard
                                    </Link>
                                </li>
                                <li className="nav-user-info">
                                    <span className="nav-user-name">👋 {user?.full_name?.split(' ')[0]}</span>
                                    <button className="btn btn-danger btn-sm" onClick={() => { logout(); setMenuOpen(false); navigate('/') }}>
                                        🚪 Salir
                                    </button>
                                </li>
                            </>
                        ) : (
                            <>
                                <li>
                                    <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setMenuOpen(false)}>
                                        🔐 Ingresar
                                    </Link>
                                </li>
                                <li>
                                    <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>
                                        📝 Registrarse
                                    </Link>
                                </li>
                            </>
                        )}
                    </>
                )}
            </ul>
        </nav>
    )
}
