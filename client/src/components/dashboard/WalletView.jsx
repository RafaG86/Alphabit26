import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'

const API = 'http://localhost:3001/api'

export default function WalletView() {
    const { user } = useAuth()
    const [balance, setBalance] = useState({ wallet_balance: 0, locked_balance: 0 })
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (user) fetchBalance()
    }, [user])

    const fetchBalance = async () => {
        try {
            const res = await fetch(`${API}/users/${user.id}/balance`)
            const data = await res.json()
            if (res.ok) setBalance(data)
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    if (loading) return <p style={{ padding: '20px', color: 'var(--text-muted)' }}>Cargando billetera...</p>

    return (
        <div style={{ padding: '20px' }}>
            <h2 style={{ marginBottom: '20px' }}>👛 Mi Billetera</h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
                {/* Available Balance */}
                <div className="glass-card" style={{ padding: '25px', borderLeft: '4px solid #4ade80' }}>
                    <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '10px' }}>Saldo Disponible</h3>
                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#fff' }}>
                        ${balance.wallet_balance?.toLocaleString()} <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>USD</span>
                    </div>
                </div>

                {/* Locked Balance */}
                <div className="glass-card" style={{ padding: '25px', borderLeft: '4px solid #f59e0b' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                        <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '10px' }}>Saldo Congelado 🔒</h3>
                        <div className="tooltip" style={{ cursor: 'help', fontSize: '1.2rem' }} title="Estos fondos provienen de tus ganancias como inversor, pero están retenidos porque tienes Deals activos como Owner que aún no has completado. Se liberarán automáticamente cuando cumplas tus compromisos.">
                            ℹ️
                        </div>
                    </div>
                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#f59e0b' }}>
                        ${balance.locked_balance?.toLocaleString()} <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>USD</span>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '10px' }}>
                        Retenido por seguridad hasta completar tus deals activos.
                    </p>
                </div>
            </div>

            <div style={{ marginTop: '30px' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '15px' }}>📜 Historial (Simulado)</h3>
                <div className="glass-card" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    El historial detallado de transacciones estará disponible próximamente.
                </div>
            </div>
        </div>
    )
}
