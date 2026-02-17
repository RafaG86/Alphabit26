import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import './LoginPage.css'

export default function LoginPage() {
    const { login, loading, isAuthenticated } = useAuth()
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [showPass, setShowPass] = useState(false)

    if (isAuthenticated) return <Navigate to="/dashboard" replace />

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        const result = await login(username, password)
        if (!result.success) setError(result.error)
    }

    return (
        <div className="login-page">
            <div className="login-card glass-card">
                <div className="login-header">
                    <h1><span className="gradient-text">Alpha</span>Bit</h1>
                    <p>Inicia sesión para acceder al panel</p>
                </div>

                <form onSubmit={handleSubmit} className="login-form">
                    {error && (
                        <div className="login-error">
                            ⚠️ {error}
                        </div>
                    )}
                    <div className="form-group">
                        <label htmlFor="username">👤 Usuario</label>
                        <input
                            id="username"
                            type="text"
                            className="input-field"
                            placeholder="Tu usuario"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            autoComplete="username"
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="password">🔒 Contraseña</label>
                        <div className="password-wrapper">
                            <input
                                id="password"
                                type={showPass ? 'text' : 'password'}
                                className="input-field"
                                placeholder="Tu contraseña"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                            />
                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPass(!showPass)}
                            >
                                {showPass ? '🙈' : '👁️'}
                            </button>
                        </div>
                    </div>
                    <button
                        type="submit"
                        className="btn btn-primary btn-lg login-btn"
                        disabled={loading}
                    >
                        {loading ? '⏳ Ingresando...' : '🚀 Ingresar'}
                    </button>
                </form>
                <div className="login-footer" style={{ textAlign: 'center', marginTop: '20px' }}>
                    <p style={{ marginBottom: '15px' }}>
                        ¿No tienes cuenta? <Link to="/register">Regístrate</Link>
                    </p>
                    <Link to="/" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none', display: 'flex', justifyContent: 'center', width: '100%' }}>
                        🏠 Volver a la página principal
                    </Link>
                </div>
            </div>
        </div>
    )
}
