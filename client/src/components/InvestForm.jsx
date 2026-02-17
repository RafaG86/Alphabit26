import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'

const API = 'http://localhost:3001/api'

export default function InvestForm({ deal, isModal, onClose, onSuccess }) {
    const { user } = useAuth()
    const [step, setStep] = useState(1)
    const [amount, setAmount] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [investmentResult, setInvestmentResult] = useState(null)
    const [payProgress, setPayProgress] = useState(0)

    const remaining = deal ? parseFloat((deal.target_amount - deal.funded_amount).toFixed(2)) : 0
    const profit = amount ? (parseFloat(amount) * 0.05).toFixed(2) : '0.00'

    // Determine if user has already invested (loose equality for safety)
    const hasInvested = deal && deal.investors && user && deal.investors.some(inv => inv.user_id == user.id)
    const minAmount = hasInvested ? 1 : 10

    // Validation Status
    const isAmountValid = amount && parseFloat(amount) > 0
    const isMinMet = amount && parseFloat(amount) >= minAmount
    const isWithinRemaining = amount && parseFloat(amount) <= remaining
    const canInvest = user && isAmountValid && isMinMet && isWithinRemaining

    // Simulate payment processing animation
    useEffect(() => {
        if (step !== 2) return
        setPayProgress(0)
        const interval = setInterval(() => {
            setPayProgress(prev => {
                if (prev >= 100) {
                    clearInterval(interval)
                    return 100
                }
                return prev + Math.random() * 15 + 5
            })
        }, 400)
        return () => clearInterval(interval)
    }, [step])

    // When simulated payment completes, submit
    useEffect(() => {
        if (payProgress >= 100 && step === 2) {
            handleInvest()
        }
    }, [payProgress])

    const handleInvest = async () => {
        setLoading(true)
        setError('')

        try {
            if (!user) throw new Error('Debes iniciar sesión para invertir')

            if (!amount || parseFloat(amount) < minAmount) {
                throw new Error(`Inversión mínima: $${minAmount} USD${hasInvested ? ' (cliente existente)' : ''}`)
            }

            if (parseFloat(amount) > remaining) throw new Error(`Máximo disponible: $${remaining.toFixed(2)} USD`)

            const res = await fetch(`${API}/investments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    deal_id: deal.id,
                    user_id: user.id,
                    amount: parseFloat(amount),
                    payment_proof: '/uploads/simulated-payment.png'
                })
            })

            const data = await res.json()
            if (!res.ok) throw new Error(data.error || 'Error al crear inversión')

            setInvestmentResult(data)
            setStep(3)
            if (onSuccess) onSuccess()
        } catch (err) {
            setError(err.message)
            setStep(1)
        } finally {
            setLoading(false)
        }
    }

    if (!deal) return null

    return (
        <div style={{ padding: '30px' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0 }}>💰 Detalle del Deal</h3>
                {isModal && (
                    <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
                )}
            </div>

            {/* Equipment / Deal Info Card */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.12), rgba(139, 92, 246, 0.08))',
                borderRadius: '14px',
                padding: '20px',
                marginBottom: '20px',
                border: '1px solid rgba(99, 102, 241, 0.2)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                    <div style={{
                        background: 'rgba(99,102,241,0.2)',
                        color: '#a5b4fc',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '0.7rem',
                        fontWeight: 600
                    }}>{deal.category || 'Equipo Electromagnético'}</div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>#{deal.id}</span>
                </div>

                <h3 style={{ margin: '0 0 4px 0', fontSize: '1.15rem' }}>🔧 {deal.equipment_name || deal.title}</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 15px 0' }}>
                    🏭 {deal.vendor || 'Proveedor'}
                </p>

                {deal.description && (
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 15px 0', fontStyle: 'italic', lineHeight: 1.5 }}>
                        "{deal.description}"
                    </p>
                )}

                {/* Key numbers */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px',
                    marginBottom: '12px'
                }}>
                    <div style={{
                        background: 'rgba(255,255,255,0.05)',
                        borderRadius: '10px',
                        padding: '12px',
                        textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Valor del Equipo</div>
                        <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#fff' }}>${deal.target_amount?.toLocaleString()}</div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>USD</div>
                    </div>
                    <div style={{
                        background: 'rgba(255,255,255,0.05)',
                        borderRadius: '10px',
                        padding: '12px',
                        textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Disponible</div>
                        <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#4ade80' }}>${remaining.toLocaleString()}</div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>USD</div>
                    </div>
                </div>

                {/* Progress bar */}
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '5px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Progreso de financiamiento</span>
                        <span style={{ color: '#a5b4fc', fontWeight: 600 }}>{deal.percent_funded || 0}%</span>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '10px', height: '8px', overflow: 'hidden' }}>
                        <div style={{
                            background: (deal.percent_funded || 0) >= 100
                                ? 'linear-gradient(90deg, #22c55e, #4ade80)'
                                : 'linear-gradient(90deg, #6366f1, #8b5cf6)',
                            height: '100%',
                            width: `${deal.percent_funded || 0}%`,
                            borderRadius: '10px',
                            transition: 'width 0.5s ease'
                        }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '5px' }}>
                        <span>👥 {deal.investor_count || 0} inversores</span>
                        <span>🏷️ Owner: {deal.owner_name}</span>
                    </div>
                </div>
            </div>

            {/* Stepper */}
            <div style={{ display: 'flex', gap: '5px', marginBottom: '20px' }}>
                {[1, 2, 3].map(s => (
                    <div key={s} style={{
                        flex: 1, height: '4px', borderRadius: '2px',
                        background: s <= step ? 'linear-gradient(90deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.1)'
                    }} />
                ))}
            </div>

            {/* Step 1: Amount */}
            {step === 1 && (
                <div className="animate-in">
                    <h4 style={{ marginBottom: '12px' }}>💵 Monto a Invertir</h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '15px' }}>
                        Inversión mínima: <strong>${minAmount} USD</strong>. ROI garantizado: <strong style={{ color: '#4ade80' }}>5%</strong>.
                        {hasInvested && <span style={{ display: 'block', color: '#6366f1', marginTop: '4px' }}>✨ Eres inversor existente: puedes invertir montos menores.</span>}
                    </p>

                    <div className="input-group">
                        <label>Monto (USD) *</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                                className="input-field"
                                type="number"
                                min={minAmount}
                                max={remaining}
                                step="1"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                placeholder="Ej: 100"
                                style={{ fontSize: '1.1rem', fontWeight: 600, flex: 1 }}
                            />
                            <button
                                onClick={() => setAmount(remaining.toString())}
                                style={{
                                    background: 'rgba(99,102,241,0.2)',
                                    border: '1px solid #6366f1',
                                    color: '#fff',
                                    borderRadius: '8px',
                                    padding: '0 15px',
                                    cursor: 'pointer',
                                    fontSize: '0.8rem',
                                    fontWeight: 600
                                }}
                            >
                                Max
                            </button>
                        </div>
                    </div>

                    {/* Quick amounts */}
                    <div style={{ display: 'flex', gap: '6px', marginBottom: '15px', flexWrap: 'wrap' }}>
                        {[10, 50, 100, 250, 500].filter(v => v <= remaining).map(v => (
                            <button
                                key={v}
                                onClick={() => setAmount(String(v))}
                                style={{
                                    background: amount === String(v) ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.05)',
                                    border: amount === String(v) ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.1)',
                                    color: '#fff',
                                    padding: '6px 14px',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontSize: '0.8rem',
                                    fontWeight: 600
                                }}
                            >
                                ${v}
                            </button>
                        ))}
                    </div>

                    {amount && parseFloat(amount) >= minAmount && (
                        <div style={{
                            background: 'rgba(74, 222, 128, 0.08)',
                            border: '1px solid rgba(74, 222, 128, 0.2)',
                            borderRadius: '12px',
                            padding: '14px',
                            marginBottom: '15px'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px' }}>
                                <span>Tu inversión:</span>
                                <strong>${parseFloat(amount).toLocaleString()} USD</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#4ade80', marginBottom: '6px' }}>
                                <span>Ganancia (5%):</span>
                                <strong>+${profit} USD</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                                <span>Total a recibir:</span>
                                <strong style={{ color: '#4ade80', fontSize: '1.05rem' }}>${(parseFloat(amount) + parseFloat(profit)).toLocaleString()} USD</strong>
                            </div>
                        </div>
                    )}

                    {error && <p style={{ color: '#ef4444', fontSize: '0.8rem', marginBottom: '10px' }}>❌ {error}</p>}

                    {!user && (
                        <p style={{ color: '#f59e0b', fontSize: '0.8rem', marginBottom: '10px' }}>
                            ⚠️ <a href="/login" style={{ color: '#6366f1' }}>Inicia sesión</a> o <a href="/register" style={{ color: '#6366f1' }}>regístrate</a> para invertir.
                        </p>
                    )}

                    <button
                        className="btn btn-primary btn-block"
                        onClick={() => { setError(''); setStep(2) }}
                        disabled={!canInvest}
                        style={{ padding: '12px', fontSize: '0.95rem', opacity: canInvest ? 1 : 0.5, cursor: canInvest ? 'pointer' : 'not-allowed' }}
                    >
                        Pagar ${amount ? parseFloat(amount).toLocaleString() : '0'} USD →
                    </button>
                </div>
            )}

            {/* Step 2: Simulated Payment Processing */}
            {step === 2 && (
                <div className="animate-in" style={{ textAlign: 'center' }}>
                    <div style={{
                        width: '80px', height: '80px',
                        margin: '0 auto 20px',
                        borderRadius: '50%',
                        background: payProgress >= 100 ? 'rgba(74,222,128,0.15)' : 'rgba(99,102,241,0.15)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '2rem',
                        transition: 'background 0.3s ease'
                    }}>
                        {payProgress >= 100 ? '✅' : '🔄'}
                    </div>

                    <h4 style={{ marginBottom: '8px' }}>
                        {payProgress >= 100 ? 'Pago Completado' : 'Procesando Pago...'}
                    </h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                        {payProgress >= 100
                            ? 'Transacción verificada exitosamente.'
                            : `Transfiriendo $${parseFloat(amount).toLocaleString()} USD...`
                        }
                    </p>

                    {/* Payment Instructions (if any) */}
                    {deal.payment_instructions && step === 2 && payProgress < 100 && (
                        <div style={{
                            background: 'rgba(245, 158, 11, 0.1)',
                            border: '1px solid rgba(245, 158, 11, 0.3)',
                            borderRadius: '8px',
                            padding: '12px',
                            marginBottom: '15px',
                            textAlign: 'left',
                            fontSize: '0.85rem'
                        }}>
                            <strong style={{ color: '#f59e0b', display: 'block', marginBottom: '5px' }}>📝 Instrucciones de Pago del Owner:</strong>
                            <p style={{ margin: 0, whiteSpace: 'pre-wrap', color: 'var(--text-muted)' }}>{deal.payment_instructions}</p>
                        </div>
                    )}

                    {/* Transaction details */}
                    <div style={{
                        background: 'rgba(255,255,255,0.04)',
                        borderRadius: '12px',
                        padding: '15px',
                        marginBottom: '15px',
                        textAlign: 'left',
                        border: '1px solid rgba(255,255,255,0.06)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '8px' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Método:</span>
                            <span>💳 Pago Simulado</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '8px' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Monto:</span>
                            <strong>${parseFloat(amount).toLocaleString()} USD</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '8px' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Equipo:</span>
                            <span>{deal.equipment_name}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Ref:</span>
                            <span style={{ fontFamily: 'monospace', color: '#a5b4fc' }}>TXN-{Date.now().toString(36).toUpperCase()}</span>
                        </div>
                    </div>

                    {/* Progress bar */}
                    <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '10px', height: '6px', overflow: 'hidden', marginBottom: '8px' }}>
                        <div style={{
                            background: payProgress >= 100
                                ? 'linear-gradient(90deg, #22c55e, #4ade80)'
                                : 'linear-gradient(90deg, #6366f1, #8b5cf6)',
                            height: '100%',
                            width: `${Math.min(100, payProgress)}%`,
                            borderRadius: '10px',
                            transition: 'width 0.3s ease'
                        }} />
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{Math.min(100, Math.round(payProgress))}%</p>
                </div>
            )}

            {/* Step 3: Confirmation */}
            {step === 3 && (
                <div className="animate-in" style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '3.5rem', marginBottom: '15px' }}>🎉</div>
                    <h3 style={{ color: '#4ade80', marginBottom: '8px' }}>¡Inversión Exitosa!</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                        Has invertido <strong>${parseFloat(amount).toLocaleString()} USD</strong> en <strong>{deal.equipment_name}</strong>.
                    </p>

                    <div style={{
                        background: 'rgba(255,255,255,0.04)',
                        borderRadius: '12px',
                        padding: '18px',
                        marginBottom: '20px',
                        textAlign: 'left',
                        border: '1px solid rgba(74,222,128,0.15)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Pieza:</span>
                            <strong>{deal.equipment_name}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Inversión:</span>
                            <strong>${parseFloat(amount).toLocaleString()} USD</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Ganancia (5%):</span>
                            <strong style={{ color: '#4ade80' }}>+${profit} USD</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                            <span>Total a recibir:</span>
                            <strong style={{ color: '#4ade80' }}>${(parseFloat(amount) + parseFloat(profit)).toLocaleString()} USD</strong>
                        </div>
                    </div>

                    <div style={{
                        background: 'rgba(99,102,241,0.08)',
                        borderRadius: '10px',
                        padding: '12px',
                        marginBottom: '20px',
                        fontSize: '0.8rem',
                        color: '#a5b4fc'
                    }}>
                        💡 Puedes seguir el estado de tu inversión en <strong>Mi Portafolio</strong> dentro del Dashboard.
                    </div>

                    <button className="btn btn-primary btn-block" onClick={onClose} style={{ padding: '12px', fontSize: '0.95rem' }}>
                        Cerrar
                    </button>
                </div>
            )}
        </div>
    )
}
