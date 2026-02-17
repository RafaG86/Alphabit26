import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import InvestForm from '../InvestForm'

const API = 'http://localhost:3001/api'

export default function ClientDashboard() {
    const { user } = useAuth()
    const [investments, setInvestments] = useState([])
    const [summary, setSummary] = useState({ total_invested: 0, total_profit: 0, pending_count: 0, verified_count: 0 })
    const [deals, setDeals] = useState([])
    const [investDeal, setInvestDeal] = useState(null)
    const [loading, setLoading] = useState(true)
    const [payoutModal, setPayoutModal] = useState(null)
    const [commissions, setCommissions] = useState({ list: [], total: 0 })

    useEffect(() => {
        if (user) {
            fetchMyInvestments()
            fetchDeals()
            if (user.role === 'admin') fetchCommissions()
        }
    }, [user])

    const fetchMyInvestments = async () => {
        try {
            const res = await fetch(`${API}/investments/my/${user.id}`)
            const data = await res.json()
            setInvestments(data.investments || [])
            setSummary(data.summary || {})
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const fetchDeals = async () => {
        try {
            const res = await fetch(`${API}/deals`)
            const data = await res.json()
            setDeals(data.deals || [])
        } catch (err) {
            console.error(err)
        }
    }

    const fetchCommissions = async () => {
        try {
            const res = await fetch(`${API}/deals/admin/commissions`)
            const data = await res.json()
            setCommissions({ list: data.commissions || [], total: data.total || 0 })
        } catch (err) {
            console.error(err)
        }
    }

    const handleCommissionPayout = async () => {
        if (!confirm(`¿Retirar todas las comisiones pendientes ($${commissions.total.toFixed(2)})?`)) return
        try {
            const res = await fetch(`${API}/deals/admin/commissions/payout`, { method: 'POST' })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            alert(data.message)
            fetchCommissions()
        } catch (err) {
            alert(err.message)
        }
    }

    const handleInvestSuccess = () => {
        setInvestDeal(null)
        fetchDeals()
        fetchMyInvestments()
    }

    const handlePayout = async () => {
        if (!payoutModal) return
        try {
            const res = await fetch(`${API}/investments/${payoutModal.id}/payout`, { method: 'POST' })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            alert(data.message)
            setPayoutModal(null)
            fetchMyInvestments()
        } catch (err) {
            alert(err.message)
        }
    }

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>⏳ Cargando...</div>

    return (
        <div style={{ padding: '20px' }}>
            <h2 style={{ marginBottom: '5px' }}>👋 Bienvenido, {user?.full_name || user?.username}</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '0.85rem' }}>
                Tu portafolio de inversiones en equipos electromagnéticos.
            </p>

            {/* Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px', marginBottom: '25px' }}>
                <div className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#6366f1' }}>${summary.total_invested?.toLocaleString()}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Invertido</div>
                </div>
                <div className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#4ade80' }}>+${summary.total_profit?.toFixed(2)}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Ganancia Total (5%)</div>
                </div>
                <div className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b' }}>{summary.pending_count}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Pendientes</div>
                </div>
                <div className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#22c55e' }}>{summary.verified_count}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Verificados</div>
                </div>
            </div>

            {/* Admin Commissions Card */}
            {user?.role === 'admin' && commissions.total > 0 && (
                <div className="glass-card" style={{ padding: '20px', marginBottom: '30px', border: '1px solid #f59e0b', background: 'rgba(245, 158, 11, 0.05)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h3 style={{ color: '#f59e0b', margin: 0 }}>💰 Comisiones Pendientes</h3>
                            <p style={{ margin: '5px 0 0', color: 'var(--text-muted)' }}>
                                Tienes <strong>{commissions.list.length}</strong> ventas con comisiones sin cobrar.
                            </p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#f59e0b' }}>
                                ${commissions.total.toLocaleString()}
                            </div>
                            <button
                                className="btn btn-sm"
                                onClick={handleCommissionPayout}
                                style={{ background: '#f59e0b', color: '#111827', fontWeight: 700, marginTop: '5px' }}
                            >
                                💸 Retirar Todo
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Available Deals */}
            <div className="glass-card" style={{ padding: '20px', marginBottom: '25px' }}>
                <h3 style={{ marginBottom: '15px' }}>🚀 Oportunidades de Inversión</h3>

                {deals.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '25px' }}>
                        <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>🔒</div>
                        <p style={{ color: 'var(--text-muted)' }}>No hay deals activos por el momento. Vuelve pronto.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px' }}>
                        {deals.map(deal => {
                            const percent = deal.percent_funded || 0
                            const remaining = deal.target_amount - deal.funded_amount
                            return (
                                <div key={deal.id} style={{
                                    background: 'rgba(255,255,255,0.03)',
                                    border: '1px solid rgba(255,255,255,0.08)',
                                    borderRadius: '14px',
                                    padding: '18px',
                                    transition: 'border-color 0.2s ease'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                                        <div>
                                            <span style={{
                                                background: 'rgba(99,102,241,0.2)',
                                                color: '#a5b4fc',
                                                padding: '2px 8px',
                                                borderRadius: '12px',
                                                fontSize: '0.65rem',
                                                fontWeight: 600
                                            }}>{deal.category || 'Equipo'}</span>
                                        </div>
                                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>#{deal.id}</span>
                                    </div>

                                    <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem' }}>🔧 {deal.equipment_name}</h4>
                                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 12px 0' }}>🏭 {deal.vendor}</p>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                                        <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                                            <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Meta</div>
                                            <div style={{ fontWeight: 700, fontSize: '1rem' }}>${deal.target_amount?.toLocaleString()}</div>
                                        </div>
                                        <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                                            <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Disponible</div>
                                            <div style={{ fontWeight: 700, fontSize: '1rem', color: '#4ade80' }}>${remaining.toLocaleString()}</div>
                                        </div>
                                    </div>

                                    {/* Progress */}
                                    <div style={{ marginBottom: '12px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', marginBottom: '4px' }}>
                                            <span style={{ color: 'var(--text-muted)' }}>👥 {deal.investor_count} inversores</span>
                                            <span style={{ color: '#a5b4fc', fontWeight: 600 }}>{percent}%</span>
                                        </div>
                                        <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', height: '6px', overflow: 'hidden' }}>
                                            <div style={{
                                                background: percent >= 100 ? 'linear-gradient(90deg, #22c55e, #4ade80)' : 'linear-gradient(90deg, #6366f1, #8b5cf6)',
                                                height: '100%',
                                                width: `${percent}%`,
                                                borderRadius: '8px',
                                                transition: 'width 0.5s ease'
                                            }} />
                                        </div>
                                    </div>

                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                                        🏷️ Owner: <strong>{deal.owner_name}</strong>
                                    </div>

                                    <button
                                        className="btn btn-primary btn-block btn-sm"
                                        onClick={() => setInvestDeal(deal)}
                                        disabled={percent >= 100}
                                        style={{ fontSize: '0.8rem' }}
                                    >
                                        {percent >= 100 ? 'Completamente Financiado' : '💰 Invertir Ahora'}
                                    </button>
                                </div>
                            )
                        })
                        }
                    </div >
                )
                }
            </div >

            {/* Admin Commissions Card */}
            {
                user?.role === 'admin' && commissions.total > 0 && (
                    <div className="glass-card" style={{ padding: '20px', marginBottom: '30px', border: '1px solid #f59e0b', background: 'rgba(245, 158, 11, 0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h3 style={{ color: '#f59e0b', margin: 0 }}>💰 Comisiones Pendientes</h3>
                                <p style={{ margin: '5px 0 0', color: 'var(--text-muted)' }}>
                                    Tienes <strong>{commissions.list.length}</strong> ventas con comisiones sin cobrar.
                                </p>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '2rem', fontWeight: 700, color: '#f59e0b' }}>
                                    ${commissions.total.toLocaleString()}
                                </div>
                                <button
                                    className="btn btn-sm"
                                    onClick={handleCommissionPayout}
                                    style={{ background: '#f59e0b', color: '#111827', fontWeight: 700, marginTop: '5px' }}
                                >
                                    💸 Retirar Todo
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* My Investments List */}
            <div className="glass-card" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '15px' }}>📋 Mis Inversiones</h3>

                {investments.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px' }}>
                        <div style={{ fontSize: '3rem', marginBottom: '10px' }}>📭</div>
                        <p style={{ color: 'var(--text-muted)' }}>No tienes inversiones aún. ¡Revisa las oportunidades arriba!</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {investments.map(inv => (
                            <div key={inv.id} style={{
                                background: 'rgba(255,255,255,0.03)',
                                border: '1px solid rgba(255,255,255,0.05)',
                                borderRadius: '12px',
                                padding: '15px'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                                    <div>
                                        <strong>{inv.equipment_name}</strong>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{inv.deal_title}</div>
                                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{inv.vendor}</div>
                                    </div>
                                    <span style={{
                                        padding: '3px 10px',
                                        borderRadius: '20px',
                                        fontSize: '0.7rem',
                                        fontWeight: 600,
                                        background: inv.payment_status === 'verified' ? 'rgba(74,222,128,0.15)' : inv.payment_status === 'rejected' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)',
                                        color: inv.payment_status === 'verified' ? '#4ade80' : inv.payment_status === 'rejected' ? '#ef4444' : '#f59e0b'
                                    }}>
                                        {inv.payment_status === 'verified' ? '✅ Verificado' : inv.payment_status === 'rejected' ? '❌ Rechazado' : '⏳ Pendiente'}
                                    </span>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', fontSize: '0.85rem' }}>
                                    <div>
                                        <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Inversión</div>
                                        <strong>${inv.amount?.toLocaleString()}</strong>
                                    </div>
                                    <div>
                                        <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Ganancia</div>
                                        <strong style={{ color: '#4ade80' }}>+${inv.profit?.toFixed(2)}</strong>
                                    </div>
                                    <div>
                                        <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Fecha</div>
                                        <span>{new Date(inv.created_at).toLocaleDateString()}</span>
                                    </div>
                                </div>

                                {/* Deal progress */}
                                <div style={{ marginTop: '10px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', marginBottom: '3px' }}>
                                        <span style={{ color: 'var(--text-muted)' }}>Progreso del Deal</span>
                                        <span>{Math.round((inv.funded_amount / inv.target_amount) * 100)}%</span>
                                    </div>
                                    <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '5px', height: '5px', overflow: 'hidden' }}>
                                        <div style={{
                                            background: '#6366f1',
                                            height: '100%',
                                            width: `${Math.min(100, (inv.funded_amount / inv.target_amount) * 100)}%`,
                                            borderRadius: '5px'
                                        }} />
                                    </div>
                                </div>


                                {/* Payout Action */}
                                {inv.payout_status === 'ready' && (
                                    <div style={{ marginTop: '15px' }}>
                                        <button
                                            className="btn btn-sm btn-block"
                                            style={{
                                                background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                                                display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px'
                                            }}
                                            onClick={() => setPayoutModal(inv)}
                                        >
                                            💰 Reclamar Ganancia
                                        </button>
                                    </div>
                                )}

                                {inv.deal_status === 'sold' && inv.payout_status === 'pending' && (
                                    <div style={{ marginTop: '15px', textAlign: 'center', color: '#f59e0b', fontSize: '0.8rem', fontStyle: 'italic' }}>
                                        ⏳ Vendido (Procesando ganancia...)
                                    </div>
                                )}

                                {inv.payout_status === 'paid' && (
                                    <div style={{ marginTop: '10px', textAlign: 'center', color: '#4ade80', fontSize: '0.8rem', fontWeight: 600 }}>
                                        ✅ Ganancia Recibida
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Payout Modal */}
            {
                payoutModal && (
                    <div className="modal-backdrop" onClick={() => setPayoutModal(null)} style={{ zIndex: 2000 }}>
                        <div className="modal-content glass-card" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px', textAlign: 'center' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '10px' }}>🎉</div>
                            <h3>¡Oportunidad Completada!</h3>
                            <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
                                Ya se realizó la venta del artículo. Tu inversión y ganancia están listas.
                            </p>

                            <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px', marginBottom: '20px' }}>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Monto Total a Recibir</div>
                                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: '#4ade80' }}>
                                    ${((payoutModal.amount || 0) + (payoutModal.profit || 0)).toLocaleString()}
                                </div>
                            </div>

                            <button
                                className="btn btn-primary btn-block"
                                onClick={handlePayout}
                                style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)' }}
                            >
                                💸 Reclamar Ganancia
                            </button>
                        </div>
                    </div>
                )
            }

            {/* Invest Modal */}
            {
                investDeal && (
                    <div className="modal-backdrop" onClick={() => setInvestDeal(null)} style={{ zIndex: 2000 }}>
                        <div
                            className="modal-content glass-card"
                            onClick={e => e.stopPropagation()}
                            style={{
                                maxWidth: '550px', width: '90%', padding: '0',
                                border: '1px solid rgba(255,255,255,0.1)',
                                boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
                                maxHeight: '90vh', overflowY: 'auto'
                            }}
                        >
                            <InvestForm
                                deal={investDeal}
                                isModal={true}
                                onClose={() => setInvestDeal(null)}
                                onSuccess={handleInvestSuccess}
                            />
                        </div>
                    </div>
                )
            }
        </div >
    )
}
