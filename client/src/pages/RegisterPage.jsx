import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './LoginPage.css' // Reuse login styles

export default function RegisterPage() {
    const [form, setForm] = useState({
        username: '',
        email: '',
        password: '',
        full_name: ''
    })
    const [error, setError] = useState('')
    const { register, loading } = useAuth()
    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        const res = await register(form)
        if (res.success) {
            navigate('/dashboard')
        } else {
            setError(res.error)
        }
    }

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    return (
        <div className="login-page">
            <div className="login-card glass-card">
                <div className="login-header">
                    <Link to="/" className="login-brand">
                        <span className="gradient-text">Alpha</span>Bit
                    </Link>
                    <h2>Crear Cuenta</h2>
                    <p>Únete para gestionar tus pedidos</p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <form onSubmit={handleSubmit} className="login-form">
                    <div className="input-group">
                        <label>Usuario</label>
                        <input
                            type="text"
                            name="username"
                            className="input-field"
                            value={form.username}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="input-group">
                        <label>Nombre Completo</label>
                        <input
                            type="text"
                            name="full_name"
                            className="input-field"
                            value={form.full_name}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="input-group">
                        <label>Email</label>
                        <input
                            type="email"
                            name="email"
                            className="input-field"
                            value={form.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="input-group">
                        <label>Contraseña</label>
                        <input
                            type="password"
                            name="password"
                            className="input-field"
                            value={form.password}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                        {loading ? 'Registrando...' : 'Registrarse'}
                    </button>
                </form>

                <div className="login-footer">
                    <p>¿Ya tienes cuenta? <Link to="/login">Inicia Sesión</Link></p>
                </div>
            </div>
        </div>
    )
}
