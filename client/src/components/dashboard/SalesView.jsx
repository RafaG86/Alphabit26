import { useState, useEffect } from 'react'

const API_URL = '/api'

export default function SalesView() {
    const [sales, setSales] = useState([])
    const [summary, setSummary] = useState(null)
    const [form, setForm] = useState({ type: 'ingreso', amount: '', description: '', category: '' })
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        try {
            const [salesRes, summaryRes] = await Promise.all([
                fetch(`${API_URL}/sales`),
                fetch(`${API_URL}/sales/summary`)
            ])
            const salesData = await salesRes.json()
            const summaryData = await summaryRes.json()
            setSales(salesData.sales || [])
            setSummary(summaryData)
        } catch (err) {
            console.error('Error:', err)
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!form.amount) return

        try {
            await fetch(`${API_URL}/sales`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...form, amount: Number(form.amount) })
            })
            setForm({ type: 'ingreso', amount: '', description: '', category: '' })
            fetchData()
        } catch (err) {
            console.error('Error:', err)
        }
    }

    const deleteSale = async (id) => {
        if (!window.confirm('¿Eliminar este registro?')) return
        try {
            await fetch(`${API_URL}/sales/${id}`, { method: 'DELETE' })
            fetchData()
        } catch (err) {
            console.error('Error:', err)
        }
    }

    return (
        <>
            <div className="dash-header">
                <h1>💰 Finanzas</h1>
                <p>Registra ingresos y costos, y visualiza tu rentabilidad</p>
            </div>

            {/* Summary cards */}
            {summary && (
                <div className="kpi-grid">
                    <div className="glass-card kpi-card income animate-in">
                        <div className="kpi-icon">💰</div>
                        <div className="kpi-label">Ingresos Totales</div>
                        <div className="kpi-value">${summary.income.toLocaleString()}</div>
                    </div>
                    <div className="glass-card kpi-card costs animate-in">
                        <div className="kpi-icon">📉</div>
                        <div className="kpi-label">Costos Totales</div>
                        <div className="kpi-value">${summary.costs.toLocaleString()}</div>
                    </div>
                    <div className="glass-card kpi-card profit animate-in">
                        <div className="kpi-icon">📈</div>
                        <div className="kpi-label">Utilidad</div>
                        <div className="kpi-value">${summary.profit.toLocaleString()}</div>
                    </div>
                    <div className="glass-card kpi-card margin animate-in">
                        <div className="kpi-icon">🎯</div>
                        <div className="kpi-label">Margen</div>
                        <div className="kpi-value">{summary.margin}%</div>
                    </div>
                </div>
            )}

            {/* New Sale Form */}
            <div className="glass-card sales-form-card">
                <h3>➕ Registrar Movimiento</h3>
                <form className="sales-form" onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label>Tipo</label>
                        <select
                            className="input-field"
                            value={form.type}
                            onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                        >
                            <option value="ingreso">💰 Ingreso</option>
                            <option value="costo">📉 Costo</option>
                        </select>
                    </div>
                    <div className="input-group">
                        <label>Monto ($)</label>
                        <input
                            className="input-field"
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            value={form.amount}
                            onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                            required
                        />
                    </div>
                    <div className="input-group">
                        <label>Descripción</label>
                        <input
                            className="input-field"
                            type="text"
                            placeholder="Descripción del movimiento"
                            value={form.description}
                            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                        />
                    </div>
                    <button className="btn btn-primary" type="submit">Guardar</button>
                </form>
            </div>

            {/* Sales List */}
            <div className="glass-card" style={{ overflow: 'auto' }}>
                {sales.length > 0 ? (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Tipo</th>
                                <th>Monto</th>
                                <th>Descripción</th>
                                <th>Categoría</th>
                                <th>Fecha</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {sales.map(sale => (
                                <tr key={sale.id}>
                                    <td>#{sale.id}</td>
                                    <td>
                                        <span className={sale.type === 'ingreso' ? 'badge badge-shipped' : 'badge badge-cancelled'}>
                                            {sale.type === 'ingreso' ? '💰 Ingreso' : '📉 Costo'}
                                        </span>
                                    </td>
                                    <td style={{
                                        fontWeight: 600,
                                        color: sale.type === 'ingreso' ? 'var(--green)' : 'var(--red)'
                                    }}>
                                        {sale.type === 'ingreso' ? '+' : '-'}${sale.amount.toLocaleString()}
                                    </td>
                                    <td>{sale.description || '—'}</td>
                                    <td>{sale.category || '—'}</td>
                                    <td style={{ fontSize: 12 }}>{new Date(sale.created_at).toLocaleDateString()}</td>
                                    <td>
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => deleteSale(sale.id)}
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
                        <div className="empty-state-icon">💰</div>
                        <p>{loading ? 'Cargando...' : 'No hay registros financieros aún'}</p>
                    </div>
                )}
            </div>
        </>
    )
}
