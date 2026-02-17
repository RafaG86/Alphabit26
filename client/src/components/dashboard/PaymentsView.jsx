import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'

export default function PaymentsView() {
    const { authFetch } = useAuth()
    const [sales, setSales] = useState([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState('ingreso') // income only for confirmation

    useEffect(() => {
        fetchSales()
    }, [filter])

    const fetchSales = async () => {
        try {
            const res = await authFetch(`/api/sales?type=${filter}`)
            const data = await res.json()
            setSales(data.sales || [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const toggleConfirm = async (id, currentStatus) => {
        try {
            const res = await authFetch(`/api/sales/${id}/confirm`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirmed: !currentStatus })
            })
            if (res.ok) {
                setSales(sales.map(s => s.id === id ? { ...s, confirmed: !currentStatus ? 1 : 0 } : s))
            }
        } catch (err) {
            console.error(err)
        }
    }

    return (
        <div className="view-container animate-in">
            <div className="view-header">
                <div>
                    <h2 className="view-title">💰 Gestión de Pagos</h2>
                    <p className="view-subtitle">Confirma y verifica los ingresos de la plataforma</p>
                </div>
                <div className="view-actions">
                    <select
                        className="input-field"
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                        style={{ width: 'auto' }}
                    >
                        <option value="ingreso">Ingresos</option>
                        <option value="costo">Costos</option>
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="loading-state">Cargando registros...</div>
            ) : (
                <div className="glass-card table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Descripción</th>
                                <th>Monto</th>
                                <th>Fecha</th>
                                <th>Estado</th>
                                <th>Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sales.map(sale => (
                                <tr key={sale.id}>
                                    <td>#{sale.id}</td>
                                    <td>
                                        <div style={{ fontWeight: 500 }}>{sale.description || 'Sin descripción'}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cat: {sale.category || 'General'}</div>
                                    </td>
                                    <td style={{ fontWeight: 'bold', color: sale.type === 'ingreso' ? 'var(--green)' : 'var(--red)' }}>
                                        {sale.type === 'ingreso' ? '+' : '-'}${sale.amount.toLocaleString()}
                                    </td>
                                    <td style={{ fontSize: '0.85rem' }}>
                                        {new Date(sale.created_at).toLocaleDateString()}
                                    </td>
                                    <td>
                                        <span className={`badge badge-${sale.confirmed ? 'shipped' : 'pending'}`} style={{ textTransform: 'uppercase', fontSize: '10px' }}>
                                            {sale.confirmed ? 'Confirmado' : 'Pendiente'}
                                        </span>
                                    </td>
                                    <td>
                                        {sale.type === 'ingreso' && (
                                            <button
                                                className={`btn btn-sm ${sale.confirmed ? 'btn-secondary' : 'btn-primary'}`}
                                                onClick={() => toggleConfirm(sale.id, sale.confirmed)}
                                                style={{ padding: '4px 12px', fontSize: '11px' }}
                                            >
                                                {sale.confirmed ? 'Anular' : 'Confirmar'}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {sales.length === 0 && (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                        No hay registros de pagos para mostrar.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
