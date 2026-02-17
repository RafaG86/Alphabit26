import { useState, useEffect } from 'react'

const API_URL = '/api'

const ROLE_MAP = { admin: 'Administrador', user: 'Usuario', vendedor: 'Vendedor' }
const ROLE_COLORS = { admin: 'var(--accent-secondary)', user: 'var(--blue)', vendedor: 'var(--green)' }

export default function UsersView() {
    const [users, setUsers] = useState([])
    const [showForm, setShowForm] = useState(false)
    const [editId, setEditId] = useState(null)
    const [form, setForm] = useState({ username: '', email: '', password: '', full_name: '', role: 'user' })
    const [loading, setLoading] = useState(true)
    const [toast, setToast] = useState(null)

    useEffect(() => { fetchUsers() }, [])

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type })
        setTimeout(() => setToast(null), 3000)
    }

    const fetchUsers = async () => {
        try {
            const res = await fetch(`${API_URL}/users`)
            const data = await res.json()
            setUsers(data.users || [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const url = editId ? `${API_URL}/users/${editId}` : `${API_URL}/users/register`
            const method = editId ? 'PUT' : 'POST'
            const body = { ...form }
            if (editId && !body.password) delete body.password

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            })

            if (!res.ok) {
                const data = await res.json()
                showToast(data.error, 'error')
                return
            }

            showToast(editId ? 'Usuario actualizado' : 'Usuario creado')
            resetForm()
            fetchUsers()
        } catch (err) {
            showToast(err.message, 'error')
        }
    }

    const startEdit = (user) => {
        setEditId(user.id)
        setForm({ username: user.username, email: user.email, password: '', full_name: user.full_name || '', role: user.role })
        setShowForm(true)
    }

    const deleteUser = async (id) => {
        if (!window.confirm('¿Eliminar este usuario?')) return
        try {
            const res = await fetch(`${API_URL}/users/${id}`, { method: 'DELETE' })
            if (!res.ok) {
                const data = await res.json()
                showToast(data.error, 'error')
                return
            }
            showToast('Usuario eliminado')
            fetchUsers()
        } catch (err) {
            showToast(err.message, 'error')
        }
    }

    const resetPassword = async (id) => {
        if (!window.confirm('¿Resetear contraseña de este usuario? Se enviará un correo con la nueva clave.')) return
        try {
            const res = await fetch(`${API_URL}/users/${id}/reset-password`, { method: 'POST' })
            const data = await res.json()
            if (!res.ok) {
                showToast(data.error, 'error')
                return
            }
            // If in simulation mode, show the temp password
            if (data.tempPassword) {
                alert(`SIMULACIÓN: La nueva contraseña es ${data.tempPassword}`)
            }
            showToast(data.message)
        } catch (err) {
            showToast(err.message, 'error')
        }
    }

    const resetCooldown = async (id) => {
        if (!window.confirm('¿Permitir a este usuario crear un deal inmediatamente (ignorar espera de 3 meses)?')) return
        try {
            const res = await fetch(`${API_URL}/users/${id}/reset-cooldown`, { method: 'POST' })
            const data = await res.json()
            if (!res.ok) {
                showToast(data.error, 'error')
                return
            }
            showToast(data.message)
            fetchUsers()
        } catch (err) {
            showToast(err.message, 'error')
        }
    }

    const getCooldownStatus = (user) => {
        if (user.cooldown_reset === 1) return { text: '🔓 Reset', color: '#4ade80' }
        if (!user.last_deal_date) return { text: '✅ Disponible', color: '#4ade80' }

        const lastDate = new Date(user.last_deal_date)
        const targetDate = new Date(lastDate)
        targetDate.setMonth(targetDate.getMonth() + 3)
        const now = new Date()

        if (now >= targetDate) return { text: '✅ Disponible', color: '#4ade80' }

        const daysLeft = Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24))
        return { text: `⏳ ${daysLeft} días`, color: '#f59e0b' }
    }

    const resetForm = () => {
        setShowForm(false)
        setEditId(null)
        setForm({ username: '', email: '', password: '', full_name: '', role: 'user' })
    }

    return (
        <>
            <div className="dash-header">
                <h1>👤 Usuarios</h1>
                <p>Gestiona los usuarios del sistema ({users.length} registrados)</p>
            </div>

            {toast && (
                <div className={`toast toast-${toast.type}`}>{toast.msg}</div>
            )}

            <div style={{ marginBottom: 20, display: 'flex', gap: 12 }}>
                <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(!showForm) }}>
                    {showForm ? '✕ Cancelar' : '➕ Nuevo Usuario'}
                </button>
            </div>

            {showForm && (
                <div className="glass-card sales-form-card animate-in">
                    <h3>{editId ? '✏️ Editar Usuario' : '➕ Nuevo Usuario'}</h3>
                    <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        <div className="input-group">
                            <label>Nombre de usuario *</label>
                            <input
                                className="input-field" type="text" placeholder="usuario123"
                                value={form.username}
                                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                                required
                            />
                        </div>
                        <div className="input-group">
                            <label>Email *</label>
                            <input
                                className="input-field" type="email" placeholder="email@ejemplo.com"
                                value={form.email}
                                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                                required
                            />
                        </div>
                        <div className="input-group">
                            <label>Nombre completo</label>
                            <input
                                className="input-field" type="text" placeholder="Juan Pérez"
                                value={form.full_name}
                                onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                            />
                        </div>
                        <div className="input-group">
                            <label>{editId ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña *'}</label>
                            <input
                                className="input-field" type="password" placeholder="••••••••"
                                value={form.password}
                                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                                required={!editId}
                            />
                        </div>
                        <div className="input-group">
                            <label>Rol</label>
                            <select
                                className="input-field"
                                value={form.role}
                                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                            >
                                <option value="user">Usuario</option>
                                <option value="vendedor">Vendedor</option>
                                <option value="admin">Administrador</option>
                            </select>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'end' }}>
                            <button className="btn btn-primary" type="submit">
                                {editId ? '💾 Guardar Cambios' : '➕ Crear Usuario'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Users Table */}
            <div className="glass-card" style={{ overflow: 'auto' }}>
                {users.length > 0 ? (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Usuario</th>
                                <th>Nombre</th>
                                <th>Email</th>
                                <th>Rol</th>
                                <th>Último Deal</th>
                                <th>Cooldown</th>
                                <th>Estado</th>
                                <th>Registro</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(user => (
                                <tr key={user.id}>
                                    <td style={{ fontWeight: 600, color: 'var(--accent-secondary)' }}>#{user.id}</td>
                                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>@{user.username}</td>
                                    <td>{user.full_name || '—'}</td>
                                    <td>{user.email}</td>
                                    <td>
                                        <span className="badge" style={{
                                            background: `${ROLE_COLORS[user.role]}15`,
                                            color: ROLE_COLORS[user.role]
                                        }}>
                                            {ROLE_MAP[user.role] || user.role}
                                        </span>
                                    </td>
                                    <td style={{ fontSize: 12 }}>{user.last_deal_date ? new Date(user.last_deal_date).toLocaleDateString() : '—'}</td>
                                    <td>
                                        <span style={{
                                            fontSize: 11, fontWeight: 600,
                                            color: getCooldownStatus(user).color,
                                            background: `${getCooldownStatus(user).color}15`,
                                            padding: '2px 6px', borderRadius: 4
                                        }}>
                                            {getCooldownStatus(user).text}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`badge ${user.active ? 'badge-shipped' : 'badge-cancelled'}`}>
                                            {user.active ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td style={{ fontSize: 12 }}>{new Date(user.created_at).toLocaleDateString()}</td>
                                    <td style={{ display: 'flex', gap: 6 }}>
                                        <button className="btn btn-secondary btn-sm" onClick={() => startEdit(user)} style={{ fontSize: 12 }}>
                                            ✏️
                                        </button>
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => resetPassword(user.id)}
                                            style={{ fontSize: 12, color: 'var(--yellow)' }}

                                            title="Resetear Contraseña"
                                        >
                                            🔑
                                        </button>
                                        <button
                                            className="btn btn-sm"
                                            onClick={() => resetCooldown(user.id)}
                                            style={{
                                                fontSize: 12,
                                                color: 'white',
                                                background: 'var(--blue)',
                                                border: 'none',
                                                padding: '4px 8px',
                                                fontWeight: 500,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px'
                                            }}
                                            title="Permitir crear deal inmediatamente (Bypasear espera de 3 meses)"
                                        >
                                            🔓 Liberar
                                        </button>
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => deleteUser(user.id)}
                                            style={{ color: 'var(--red)', fontSize: 12 }}
                                        >
                                            🗑
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="empty-state">
                        <div className="empty-state-icon">👤</div>
                        <p>{loading ? 'Cargando...' : 'No hay usuarios registrados'}</p>
                    </div>
                )}
            </div >
        </>
    )
}
