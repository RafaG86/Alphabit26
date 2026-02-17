import { useState, useEffect } from 'react'

const API_URL = '/api'

export default function ClientsView() {
    const [clients, setClients] = useState([])
    const [total, setTotal] = useState(0)
    const [search, setSearch] = useState('')
    const [showForm, setShowForm] = useState(false)
    const [editId, setEditId] = useState(null)
    const [detail, setDetail] = useState(null)
    const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', address: '', notes: '' })
    const [loading, setLoading] = useState(true)
    const [toast, setToast] = useState(null)

    useEffect(() => { fetchClients() }, [search])

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type })
        setTimeout(() => setToast(null), 3000)
    }

    const fetchClients = async () => {
        try {
            const params = new URLSearchParams()
            if (search) params.set('search', search)
            const res = await fetch(`${API_URL}/clients?${params}`)
            const data = await res.json()
            setClients(data.clients || [])
            setTotal(data.total || 0)
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const viewDetail = async (id) => {
        try {
            const res = await fetch(`${API_URL}/clients/${id}`)
            const data = await res.json()
            setDetail(data)
        } catch (err) {
            console.error(err)
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const url = editId ? `${API_URL}/clients/${editId}` : `${API_URL}/clients`
            const method = editId ? 'PUT' : 'POST'

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            })

            if (!res.ok) {
                const data = await res.json()
                showToast(data.error, 'error')
                return
            }

            showToast(editId ? 'Cliente actualizado' : 'Cliente creado')
            resetForm()
            fetchClients()
        } catch (err) {
            showToast(err.message, 'error')
        }
    }

    const startEdit = (client) => {
        setEditId(client.id)
        setForm({
            name: client.name, email: client.email || '', phone: client.phone || '',
            company: client.company || '', address: client.address || '', notes: client.notes || ''
        })
        setShowForm(true)
        setDetail(null)
    }

    const deleteClient = async (id) => {
        if (!window.confirm('¿Eliminar este cliente? Sus pedidos no se borrarán.')) return
        try {
            await fetch(`${API_URL}/clients/${id}`, { method: 'DELETE' })
            showToast('Cliente eliminado')
            if (detail?.id === id) setDetail(null)
            fetchClients()
        } catch (err) {
            showToast(err.message, 'error')
        }
    }

    const resetForm = () => {
        setShowForm(false)
        setEditId(null)
        setForm({ name: '', email: '', phone: '', company: '', address: '', notes: '' })
    }

    const getClientBadge = (orderCount) => {
        if (!orderCount || orderCount === 0) return { label: 'Lead', color: '#ff9ff3' }
        if (orderCount === 1) return { label: 'Activo', color: '#00cec9' }
        return { label: 'Recurrente', color: '#6c5ce7' }
    }

    return (
        <>
            <div className="dash-header">
                <h1>🏢 Clientes</h1>
                <p>Directorio de clientes y su historial de pedidos ({total} total)</p>
            </div>

            {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}

            <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
                <input
                    className="input-field"
                    placeholder="🔍 Buscar por nombre, email, teléfono o empresa..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{ maxWidth: 400 }}
                />
                <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(!showForm) }}>
                    {showForm ? '✕ Cancelar' : '➕ Nuevo Cliente'}
                </button>
            </div>

            {/* Create/Edit Form */}
            {showForm && (
                <div className="glass-card sales-form-card animate-in">
                    <h3>{editId ? '✏️ Editar Cliente' : '➕ Nuevo Cliente'}</h3>
                    <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        <div className="input-group">
                            <label>Nombre *</label>
                            <input className="input-field" type="text" placeholder="Nombre completo"
                                value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                        </div>
                        <div className="input-group">
                            <label>Email</label>
                            <input className="input-field" type="email" placeholder="email@ejemplo.com"
                                value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                        </div>
                        <div className="input-group">
                            <label>Teléfono</label>
                            <input className="input-field" type="tel" placeholder="+54 11 1234 5678"
                                value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                        </div>
                        <div className="input-group">
                            <label>Empresa</label>
                            <input className="input-field" type="text" placeholder="Nombre de empresa"
                                value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} />
                        </div>
                        <div className="input-group" style={{ gridColumn: '1 / -1' }}>
                            <label>Dirección</label>
                            <input className="input-field" type="text" placeholder="Dirección completa"
                                value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                        </div>
                        <div className="input-group" style={{ gridColumn: '1 / -1' }}>
                            <label>Notas</label>
                            <textarea className="input-field" placeholder="Notas sobre el cliente..."
                                value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                        </div>
                        <div>
                            <button className="btn btn-primary" type="submit">
                                {editId ? '💾 Guardar Cambios' : '➕ Crear Cliente'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Client Detail Modal */}
            {detail && (
                <div className="modal-overlay" onClick={() => setDetail(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700, maxHeight: '90vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <h3 style={{ marginBottom: 4 }}>🏢 {detail.name}</h3>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <span style={{
                                        padding: '2px 10px',
                                        borderRadius: '12px',
                                        fontSize: '11px',
                                        fontWeight: 'bold',
                                        background: getClientBadge(detail.orders?.length).color,
                                        color: '#fff'
                                    }}>
                                        {getClientBadge(detail.orders?.length).label}
                                    </span>
                                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                        #{detail.id}
                                    </span>
                                </div>
                            </div>
                            <button className="btn btn-secondary btn-sm" onClick={() => setDetail(null)}>✕</button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, margin: '24px 0', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', fontSize: 13 }}>
                            <div><span style={{ color: 'var(--text-muted)' }}>📧 Email:</span><br />{detail.email || '—'}</div>
                            <div><span style={{ color: 'var(--text-muted)' }}>📞 Teléfono:</span><br />{detail.phone || '—'}</div>
                            <div><span style={{ color: 'var(--text-muted)' }}>🏢 Empresa:</span><br />{detail.company || '—'}</div>
                            <div><span style={{ color: 'var(--text-muted)' }}>📍 Dirección:</span><br />{detail.address || '—'}</div>
                        </div>

                        {detail.notes && (
                            <div style={{ marginBottom: 24 }}>
                                <h4 style={{ fontSize: 14, marginBottom: 8, color: 'var(--text-muted)' }}>Notas</h4>
                                <p style={{ fontSize: 13, background: 'rgba(255,243,191,0.05)', padding: 12, borderRadius: 8, borderLeft: '3px solid var(--yellow)' }}>
                                    {detail.notes}
                                </p>
                            </div>
                        )}

                        <div className="timeline-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                            <h4 style={{ fontSize: 15 }}>🗓️ Seguimiento del Cliente</h4>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{detail.orders?.length || 0} servicios</span>
                        </div>

                        {detail.orders?.length > 0 ? (
                            <div className="timeline">
                                {detail.orders.map(o => (
                                    <div key={o.id} className="timeline-item">
                                        <div className={`timeline-dot ${o.status}`}></div>
                                        <div className="timeline-content">
                                            <div className="timeline-header">
                                                <span className="timeline-title">{o.product}</span>
                                                <span className="timeline-date">{new Date(o.created_at).toLocaleDateString()}</span>
                                            </div>
                                            <div className="timeline-body">
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span>Monto: <strong>${o.total_price?.toLocaleString()}</strong></span>
                                                    <span className={`badge badge-${o.status === 'entregado' || o.status === 'pagado' ? 'shipped' :
                                                        o.status === 'cancelado' ? 'cancelled' : 'pending'
                                                        }`} style={{ fontSize: 10 }}>
                                                        {o.status.toUpperCase()}
                                                    </span>
                                                </div>
                                                {o.notes && <p style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' }}>"{o.notes}"</p>}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                <div className="timeline-item">
                                    <div className="timeline-dot" style={{ borderColor: 'var(--primary)' }}></div>
                                    <div className="timeline-content" style={{ opacity: 0.7 }}>
                                        <div className="timeline-header">
                                            <span className="timeline-title">Primer Contacto</span>
                                            <span className="timeline-date">{new Date(detail.created_at).toLocaleDateString()}</span>
                                        </div>
                                        <div className="timeline-body">
                                            Cliente registrado en el sistema.
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                                <p>No hay historial de servicios para este cliente.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Clients Table */}
            <div className="glass-card" style={{ overflow: 'auto' }}>
                {clients.length > 0 ? (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Nombre</th>
                                <th>Empresa</th>
                                <th>Email</th>
                                <th>Teléfono</th>
                                <th>Estado</th>
                                <th>Registro</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {clients.map(client => (
                                <tr key={client.id}>
                                    <td style={{ fontWeight: 600, color: 'var(--accent-secondary)' }}>#{client.id}</td>
                                    <td style={{ fontWeight: 500, color: 'var(--text-primary)', cursor: 'pointer' }}
                                        onClick={() => viewDetail(client.id)}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            {client.name}
                                            <span style={{
                                                padding: '1px 6px',
                                                borderRadius: '8px',
                                                fontSize: '9px',
                                                fontWeight: 'bold',
                                                background: getClientBadge(client.order_count || (client.orders ? client.orders.length : 0)).color,
                                                color: '#fff',
                                                textTransform: 'uppercase'
                                            }}>
                                                {getClientBadge(client.order_count || (client.orders ? client.orders.length : 0)).label}
                                            </span>
                                        </div>
                                    </td>
                                    <td>{client.company || '—'}</td>
                                    <td>{client.email || '—'}</td>
                                    <td>{client.phone || '—'}</td>
                                    <td>
                                        <span className={`badge ${client.active ? 'badge-shipped' : 'badge-cancelled'}`}>
                                            {client.active ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td style={{ fontSize: 12 }}>{new Date(client.created_at).toLocaleDateString()}</td>
                                    <td style={{ display: 'flex', gap: 6 }}>
                                        <button className="btn btn-secondary btn-sm" onClick={() => startEdit(client)} style={{ fontSize: 12 }}>✏️</button>
                                        <button className="btn btn-secondary btn-sm" onClick={() => deleteClient(client.id)}
                                            style={{ color: 'var(--red)', fontSize: 12 }}>🗑</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="empty-state">
                        <div className="empty-state-icon">🏢</div>
                        <p>{loading ? 'Cargando...' : 'No hay clientes registrados'}</p>
                    </div>
                )}
            </div>
        </>
    )
}
