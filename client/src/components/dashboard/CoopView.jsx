import { useState, useEffect } from 'react'

const API_URL = '/api'

export default function CoopView() {
    const [members, setMembers] = useState([])
    const [performance, setPerformance] = useState([])
    const [coopSales, setCoopSales] = useState([])
    const [showForm, setShowForm] = useState(false)
    const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'vendedor' })
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchAll()
    }, [])

    const fetchAll = async () => {
        try {
            const [membersRes, perfRes, salesRes] = await Promise.all([
                fetch(`${API_URL}/coop/members`),
                fetch(`${API_URL}/coop/performance`),
                fetch(`${API_URL}/coop/sales`)
            ])
            const membersData = await membersRes.json()
            const perfData = await perfRes.json()
            const salesData = await salesRes.json()
            setMembers(membersData.members || [])
            setPerformance(perfData.performance || [])
            setCoopSales(salesData.sales || [])
        } catch (err) {
            console.error('Error:', err)
        } finally {
            setLoading(false)
        }
    }

    const addMember = async (e) => {
        e.preventDefault()
        if (!form.name) return
        try {
            await fetch(`${API_URL}/coop/members`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            })
            setForm({ name: '', email: '', phone: '', role: 'vendedor' })
            setShowForm(false)
            fetchAll()
        } catch (err) {
            console.error('Error:', err)
        }
    }

    const deleteMember = async (id) => {
        if (!window.confirm('¿Eliminar este miembro?')) return
        try {
            await fetch(`${API_URL}/coop/members/${id}`, { method: 'DELETE' })
            fetchAll()
        } catch (err) {
            console.error('Error:', err)
        }
    }

    return (
        <>
            <div className="dash-header">
                <h1>🤝 Venta Cooperativa</h1>
                <p>Gestiona tu equipo de vendedores, comisiones y rendimiento</p>
            </div>

            <div style={{ marginBottom: 20 }}>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? '✕ Cancelar' : '➕ Agregar Miembro'}
                </button>
            </div>

            {/* Add Member Form */}
            {showForm && (
                <div className="glass-card sales-form-card animate-in">
                    <h3>Nuevo Miembro</h3>
                    <form className="sales-form" onSubmit={addMember}>
                        <div className="input-group">
                            <label>Nombre *</label>
                            <input
                                className="input-field"
                                type="text"
                                placeholder="Nombre completo"
                                value={form.name}
                                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                                required
                            />
                        </div>
                        <div className="input-group">
                            <label>Email</label>
                            <input
                                className="input-field"
                                type="email"
                                placeholder="email@ejemplo.com"
                                value={form.email}
                                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                            />
                        </div>
                        <div className="input-group">
                            <label>Rol</label>
                            <select
                                className="input-field"
                                value={form.role}
                                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                            >
                                <option value="vendedor">Vendedor</option>
                                <option value="coordinador">Coordinador</option>
                                <option value="gerente">Gerente</option>
                            </select>
                        </div>
                        <button className="btn btn-primary" type="submit">Guardar</button>
                    </form>
                </div>
            )}

            <div className="coop-grid">
                {/* Team Members */}
                <div className="glass-card coop-card">
                    <h3>👥 Equipo ({members.length})</h3>
                    {members.length > 0 ? (
                        members.map(member => {
                            const perf = performance.find(p => p.id === member.id)
                            return (
                                <div key={member.id} className="member-item">
                                    <div className="member-avatar">
                                        {member.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="member-info">
                                        <div className="member-name">{member.name}</div>
                                        <div className="member-role">{member.role} • {member.email || 'Sin email'}</div>
                                    </div>
                                    <div className="member-stats">
                                        <div className="member-revenue">${(perf?.total_revenue || 0).toLocaleString()}</div>
                                        <div className="member-sales">{perf?.total_sales || 0} ventas</div>
                                    </div>
                                    <button
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => deleteMember(member.id)}
                                        style={{ color: 'var(--red)', fontSize: 11, padding: '6px 10px' }}
                                    >
                                        🗑
                                    </button>
                                </div>
                            )
                        })
                    ) : (
                        <div className="empty-state">
                            <div className="empty-state-icon">👥</div>
                            <p>No hay miembros aún</p>
                        </div>
                    )}
                </div>

                {/* Performance */}
                <div className="glass-card coop-card">
                    <h3>🏆 Rendimiento</h3>
                    {performance.length > 0 ? (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Miembro</th>
                                    <th>Ventas</th>
                                    <th>Revenue</th>
                                    <th>Comisiones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {performance.map(p => (
                                    <tr key={p.id}>
                                        <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{p.name}</td>
                                        <td>{p.total_sales}</td>
                                        <td style={{ color: 'var(--green)', fontWeight: 600 }}>${p.total_revenue.toLocaleString()}</td>
                                        <td style={{ color: 'var(--accent-secondary)' }}>${p.total_commissions.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="empty-state">
                            <div className="empty-state-icon">🏆</div>
                            <p>Sin datos de rendimiento</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Recent Coop Sales */}
            <div className="glass-card" style={{ padding: 24, overflow: 'auto' }}>
                <h3 style={{ marginBottom: 16 }}>📋 Ventas Cooperativas Recientes</h3>
                {coopSales.length > 0 ? (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Vendedor</th>
                                <th>Venta</th>
                                <th>Monto</th>
                                <th>Comisión %</th>
                                <th>Comisión $</th>
                                <th>Fecha</th>
                            </tr>
                        </thead>
                        <tbody>
                            {coopSales.map(cs => (
                                <tr key={cs.id}>
                                    <td style={{ fontWeight: 500 }}>{cs.member_name}</td>
                                    <td>{cs.sale_description}</td>
                                    <td>${cs.sale_amount?.toLocaleString()}</td>
                                    <td>{cs.commission_pct}%</td>
                                    <td style={{ color: 'var(--green)', fontWeight: 600 }}>${cs.commission_amount?.toLocaleString()}</td>
                                    <td style={{ fontSize: 12 }}>{new Date(cs.created_at).toLocaleDateString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="empty-state">
                        <p>No hay ventas cooperativas registradas</p>
                    </div>
                )}
            </div>
        </>
    )
}
