import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'

const API = 'http://localhost:3001/api'

export default function InvestmentsView() {
    const { user } = useAuth()
    const [investments, setInvestments] = useState([])
    const [filter, setFilter] = useState('all')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (user) fetchInvestments()
    }, [filter, user])

    const fetchInvestments = async () => {
        setLoading(true)
        try {
            const url = filter !== 'all' ? `${API}/investments?status=${filter}` : `${API}/investments`
            const res = await fetch(url)
            const data = await res.json()
            setInvestments(data.investments || [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const handleVerify = async (id, status) => {
        if (!confirm(`¿Marcar este pago como ${status}?`)) return
        try {
            const res = await fetch(`${API}/investments/${id}/verify`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    payment_status: status,
                    verified_by: user.id
                })
            })
            if (!res.ok) {
                const data = await res.json()
                throw new Error(data.error)
            }
            fetchInvestments()
        } catch (err) {
            alert(err.message)
        }
    }

    const pendingCount = investments.filter(i => i.payment_status === 'pending').length
    const verifiedCount = investments.filter(i => i.payment_status === 'verified').length
    const totalInvested = investments.reduce((sum, i) => sum + i.amount, 0)

    return (
        <div style={{ padding: '20px' }}>
            <h2 style={{ marginBottom: '20px' }}>💳 Verificación de Pagos</h2>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px', marginBottom: '20px' }}>
                <div className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b' }}>{pendingCount}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Pendientes</div>
                </div>
                <div className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#4ade80' }}>{verifiedCount}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Verificados</div>
                </div>
                <div className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#6366f1' }}>${totalInvested.toLocaleString()}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Invertido</div>
                </div>
            </div>

            {/* Filter */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '15px', flexWrap: 'wrap' }}>
                {['all', 'pending', 'verified', 'rejected'].map(f => (
                    <button
                        key={f}
                        className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setFilter(f)}
                        style={{ fontSize: '0.8rem' }}
                    >
                        {f === 'all' ? 'Todos' : f === 'pending' ? '⏳ Pendientes' : f === 'verified' ? '✅ Verificados' : '❌ Rechazados'}
                    </button>
                ))}
            </div>

            {/* Table */}
            {loading ? (
                <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>⏳ Cargando...</p>
            ) : investments.length === 0 ? (
                <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
                    <p>No hay inversiones para mostrar.</p>
                </div>
            ) : (
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr>
                                <th style={thStyle}>Inversor</th>
                                <th style={thStyle}>Deal</th>
                                <th style={thStyle}>Equipo</th>
                                <th style={thStyle}>Monto</th>
                                <th style={thStyle}>Ganancia</th>
                                <th style={thStyle}>Estado Pago</th>
                                <th style={thStyle}>Estado Cobro</th>
                                <th style={thStyle}>Comprobante</th>
                                <th style={thStyle}>Fecha</th>
                                <th style={thStyle}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {investments.map(inv => (
                                <tr key={inv.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <td style={tdStyle}>
                                        <strong>{inv.full_name || inv.username}</strong>
                                        <br />
                                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{inv.email}</span>
                                    </td>
                                    <td style={tdStyle}>{inv.deal_title}</td>
                                    <td style={tdStyle}>{inv.equipment_name}</td>
                                    <td style={tdStyle}><strong>${inv.amount?.toLocaleString()}</strong></td>
                                    <td style={{ ...tdStyle, color: '#4ade80' }}>+${inv.profit?.toFixed(2)}</td>
                                    <td style={tdStyle}>
                                        <span style={{
                                            padding: '3px 10px',
                                            borderRadius: '20px',
                                            fontSize: '0.75rem',
                                            fontWeight: 600,
                                            background: inv.payment_status === 'verified' ? 'rgba(74,222,128,0.15)' : inv.payment_status === 'rejected' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)',
                                            color: inv.payment_status === 'verified' ? '#4ade80' : inv.payment_status === 'rejected' ? '#ef4444' : '#f59e0b'
                                        }}>
                                            {inv.payment_status === 'verified' ? '✅ Verificado' : inv.payment_status === 'rejected' ? '❌ Rechazado' : '⏳ Pendiente'}
                                        </span>
                                    </td>
                                    <td style={tdStyle}>
                                        {inv.payout_status === 'ready' && <span style={{ color: '#f59e0b', fontWeight: 600 }}>⏳ Listo para retiro</span>}
                                        {inv.payout_status === 'paid' && <span style={{ color: '#4ade80', fontWeight: 600 }}>✅ Pagado</span>}
                                        {(!inv.payout_status || inv.payout_status === 'pending') && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>-</span>}
                                    </td>
                                    <td style={tdStyle}>
                                        {inv.payment_proof ? (
                                            <a
                                                href={`http://localhost:3001${inv.payment_proof}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                style={{ color: '#6366f1' }}
                                            >
                                                📎 Ver Comprobante
                                            </a>
                                        ) : (
                                            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Sin comprobante</span>
                                        )}
                                    </td>
                                    <td style={tdStyle}>{new Date(inv.created_at).toLocaleDateString()}</td>
                                    <td style={tdStyle}>
                                        {inv.payment_status === 'pending' && (
                                            <div style={{ display: 'flex', gap: '5px' }}>
                                                <button
                                                    className="btn btn-sm"
                                                    style={{ fontSize: '0.7rem', padding: '4px 8px', background: '#22c55e' }}
                                                    onClick={() => handleVerify(inv.id, 'verified')}
                                                >
                                                    ✅ Aprobar
                                                </button>
                                                <button
                                                    className="btn btn-sm"
                                                    style={{ fontSize: '0.7rem', padding: '4px 8px', background: '#ef4444' }}
                                                    onClick={() => handleVerify(inv.id, 'rejected')}
                                                >
                                                    ❌ Rechazar
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}

const thStyle = { textAlign: 'left', padding: '10px', fontSize: '0.8rem', color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.1)' }
const tdStyle = { padding: '10px', fontSize: '0.85rem' }
