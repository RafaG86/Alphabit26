import { useState, useEffect } from 'react'

const API = 'http://localhost:3001/api'

export default function DashboardHome() {
    const [stats, setStats] = useState({
        activeDeals: 0,
        totalFunded: 0,
        pendingVerifications: 0,
        totalInvestors: 0,
        totalEquipment: 0
    })
    const [recentDeals, setRecentDeals] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        try {
            const [dealsRes, investmentsRes, equipRes] = await Promise.all([
                fetch(`${API}/deals`),
                fetch(`${API}/investments`),
                fetch(`${API}/equipment`)
            ])
            const dealsData = await dealsRes.json()
            const investData = await investmentsRes.json()
            const equipData = await equipRes.json()

            const deals = dealsData.deals || []
            const investments = investData.investments || []

            setStats({
                activeDeals: deals.filter(d => d.status === 'open').length,
                totalFunded: deals.reduce((sum, d) => sum + (d.funded_amount || 0), 0),
                pendingVerifications: investments.filter(i => i.payment_status === 'pending').length,
                totalInvestors: new Set(investments.map(i => i.user_id)).size,
                totalEquipment: (equipData.equipment || []).length
            })
            setRecentDeals(deals.slice(0, 5))
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>⏳ Cargando dashboard...</div>

    return (
        <div style={{ padding: '20px' }}>
            <h2 style={{ marginBottom: '20px' }}>📊 Panel de Control</h2>

            {/* KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px', marginBottom: '25px' }}>
                <KpiCard icon="📦" label="Deals Activos" value={stats.activeDeals} color="#6366f1" />
                <KpiCard icon="💰" label="Total Financiado" value={`$${stats.totalFunded.toLocaleString()}`} color="#4ade80" />
                <KpiCard icon="⏳" label="Pagos Pendientes" value={stats.pendingVerifications} color="#f59e0b" />
                <KpiCard icon="👥" label="Inversores Únicos" value={stats.totalInvestors} color="#8b5cf6" />
                <KpiCard icon="🔧" label="Equipos en Catálogo" value={stats.totalEquipment} color="#06b6d4" />
            </div>

            {/* Recent Deals */}
            <div className="glass-card" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '15px' }}>📦 Deals Recientes</h3>
                {recentDeals.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No hay deals aún.</p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {recentDeals.map(deal => (
                            <div key={deal.id} style={{
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                padding: '12px', borderRadius: '10px', background: 'rgba(255,255,255,0.03)',
                                border: '1px solid rgba(255,255,255,0.05)'
                            }}>
                                <div>
                                    <strong style={{ fontSize: '0.9rem' }}>{deal.equipment_name}</strong>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Owner: {deal.owner_name}</div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>${deal.target_amount?.toLocaleString()}</div>
                                    <div style={{
                                        fontSize: '0.75rem',
                                        color: deal.status === 'open' ? '#6366f1' : deal.status === 'funded' ? '#4ade80' : '#ef4444'
                                    }}>
                                        {deal.percent_funded}% financiado
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

function KpiCard({ icon, label, value, color }) {
    return (
        <div className="glass-card" style={{ padding: '20px', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '5px' }}>{icon}</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color }}>{value}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '5px' }}>{label}</div>
        </div>
    )
}
