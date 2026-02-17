import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'

const API_URL = 'http://localhost:3001/api'

const PRODUCTS_USD = [
    { name: 'Landing Page Express', price: 150 },
    { name: 'Sitio Web Corporativo', price: 600 },
    { name: 'Automatización de Procesos', price: 400 },
    { name: 'E-commerce Básico', price: 800 },
    { name: 'Consultoría Especializada', price: 50 },
    { name: 'Desarrollo a Medida', price: 1200 },
    { name: 'Automatización n8n', price: 350 },
    { name: 'Scripts de Datos (ETL)', price: 500 },
    { name: 'Dashboard BI', price: 1200 },
    { name: 'Otros Servicios', price: 0 }
]

export default function OrderForm({ selectedProduct, isModal, onClose }) {
    const { user, login, register } = useAuth()
    const [trm, setTrm] = useState(4150)
    const [step, setStep] = useState(1) // 1: Description, 2: Payment, 3: Account, 4: Meeting/Success
    const [hasPaid, setHasPaid] = useState(false)
    const [form, setForm] = useState({
        customer_name: '',
        email: '',
        phone: '',
        product: '',
        quantity: 1,
        unit_price: 0,
        notes: '',
        username: '',
        password: ''
    })
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [complete, setComplete] = useState(false)

    useEffect(() => {
        fetch('http://localhost:3001/api/trm')
            .then(res => res.json())
            .then(data => {
                if (data.value) setTrm(data.value)
            })
            .catch(err => console.error(err))
    }, [])

    useEffect(() => {
        if (selectedProduct && selectedProduct.name) {
            const product = PRODUCTS_USD.find(p => p.name === selectedProduct.name)
            const priceCOP = product ? Math.round(product.price * trm) : 0
            setForm(f => ({ ...f, product: selectedProduct.name, unit_price: priceCOP }))
        }
    }, [selectedProduct, trm])

    useEffect(() => {
        if (user) {
            setForm(f => ({
                ...f,
                customer_name: user.full_name || '',
                email: user.email || ''
            }))
        }
    }, [user])

    const handleChange = (e) => {
        const { name, value } = e.target
        if (name === 'product') {
            const selected = PRODUCTS_USD.find(p => p.name === value)
            const priceCOP = selected ? Math.round(selected.price * trm) : 0
            setForm(f => ({ ...f, product: value, unit_price: priceCOP }))
        } else {
            setForm(f => ({ ...f, [name]: value }))
        }
    }

    const nextStep = () => {
        if (step === 2 && user) {
            setStep(4)
        } else {
            setStep(s => s + 1)
        }
    }
    const prevStep = () => {
        if (step === 4 && user) {
            setStep(2)
        } else {
            setStep(s => s - 1)
        }
    }

    const handleRegister = async () => {
        setLoading(true)
        setError('')
        try {
            // First, try to register
            const result = await register({
                username: form.username,
                email: form.email,
                password: form.password,
                full_name: form.customer_name
            })

            if (result.success) {
                setStep(4)
                return
            }

            // If user/email already exists, try logging in with the provided credentials
            if (result.error && result.error.includes('ya existe')) {
                console.log('User already exists, attempting auto-login...')
                const loginResult = await login(form.username, form.password)
                if (loginResult.success) {
                    setStep(4)
                    return
                }
                // Login failed — maybe the email belongs to a different username
                setError('Este email ya tiene una cuenta asociada. Usa tu nombre de usuario existente o un email diferente.')
                return
            }

            setError(result.error || 'Error al crear cuenta')
        } catch (err) {
            console.error('Registration Error:', err)
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const handleSubmitOrder = async () => {
        setLoading(true)
        setError('')

        try {
            const res = await fetch(`${API_URL}/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...form,
                    created_by: user?.id,
                    status: hasPaid ? 'pagado' : 'pendiente'
                })
            })

            if (!res.ok) {
                const data = await res.json()
                throw new Error(data.error || 'Error al crear pedido')
            }

            setComplete(true)
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const renderStepper = () => (
        <div className="stepper" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px', position: 'relative' }}>
            {[1, 2, 3, 4].map((s) => (
                <div key={s} style={{
                    zIndex: 1,
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    background: step >= s ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 'bold',
                    color: step >= s ? '#fff' : 'rgba(255,255,255,0.3)',
                    transition: 'all 0.3s ease'
                }}>
                    {s < step ? '✓' : s}
                </div>
            ))}
            <div style={{
                position: 'absolute',
                top: '50%',
                left: '0',
                right: '0',
                height: '2px',
                background: 'rgba(255,255,255,0.1)',
                zIndex: 0,
                transform: 'translateY(-50%)'
            }}>
                <div style={{
                    width: `${((step - 1) / 3) * 100}%`,
                    height: '100%',
                    background: 'var(--primary)',
                    transition: 'width 0.3s ease'
                }} />
            </div>
        </div>
    )

    const renderStep1 = () => (
        <div className="animate-in">
            <h4 style={{ marginBottom: '15px' }}>📝 Detalles del Proyecto</h4>
            <div className="order-form-row">
                <div className="input-group">
                    <label>Nombre completo *</label>
                    <input className="input-field" type="text" name="customer_name" value={form.customer_name} onChange={handleChange} required />
                </div>
                <div className="input-group">
                    <label>Teléfono / WhatsApp</label>
                    <input className="input-field" type="tel" name="phone" value={form.phone} onChange={handleChange} />
                </div>
            </div>
            <div className="input-group">
                <label>Email *</label>
                <input className="input-field" type="email" name="email" value={form.email} onChange={handleChange} required />
            </div>
            <div className="input-group">
                <label>Producto / Servicio *</label>
                <select className="input-field" name="product" value={form.product} onChange={handleChange} required>
                    <option value="">Selecciona un servicio</option>
                    {PRODUCTS_USD.map((p, i) => (
                        <option key={i} value={p.name}>{p.name} - ${Math.round(p.price * trm).toLocaleString()} COP</option>
                    ))}
                </select>
            </div>
            <div className="input-group">
                <label>Descripción del proyecto / Notas</label>
                <textarea className="input-field" name="notes" placeholder="Cuéntanos más sobre lo que necesitas..." value={form.notes} onChange={handleChange} rows={4} />
            </div>
            <button className="btn btn-primary btn-block" type="button" onClick={nextStep} disabled={!form.product || !form.customer_name || !form.email}>
                Continuar al Pago →
            </button>
        </div>
    )

    const renderStep2 = () => (
        <div className="animate-in">
            <h4 style={{ marginBottom: '15px' }}>💳 Realizar Pago</h4>
            <div className="glass-card" style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', marginBottom: '20px' }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Monto a pagar:</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--accent-secondary)' }}>
                    ${(form.unit_price * form.quantity).toLocaleString()} <small>COP</small>
                </div>
            </div>

            {!hasPaid ? (
                <div style={{ textAlign: 'center', padding: '20px', border: '1px dashed rgba(255,255,255,0.2)', borderRadius: '12px', marginBottom: '20px' }}>
                    <p style={{ fontSize: '0.9rem', marginBottom: '15px' }}>Confirma tu pago para configurar tu cuenta y agendar.</p>
                    <button className="btn btn-primary btn-block" type="button" onClick={() => setHasPaid(true)}>
                        💰 Pagar Ahora (Simulado)
                    </button>
                </div>
            ) : (
                <div className="animate-in" style={{ textAlign: 'center', padding: '20px', background: 'rgba(0,184,148,0.1)', border: '1px solid var(--green)', borderRadius: '12px', marginBottom: '20px' }}>
                    <p style={{ color: 'var(--green)', fontWeight: 'bold' }}>✅ Pago confirmado</p>
                </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-secondary btn-block" type="button" onClick={prevStep}>Atrás</button>
                <button className="btn btn-primary btn-block" type="button" onClick={nextStep} disabled={!hasPaid}>
                    Continuar →
                </button>
            </div>
        </div>
    )

    const renderStep3 = () => (
        <div className="animate-in">
            <h4 style={{ marginBottom: '15px' }}>🔐 Configuración de Cuenta</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                Crea tus credenciales para acceder a tu panel y seguir tu pedido.
            </p>
            <div className="input-group">
                <label>Nombre de Usuario *</label>
                <input
                    className="input-field"
                    type="text"
                    name="username"
                    value={form.username}
                    onChange={handleChange}
                    placeholder="Ej: juanperez123"
                    required
                />
            </div>
            <div className="input-group">
                <label>Contraseña *</label>
                <input
                    className="input-field"
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Mínimo 6 caracteres"
                    required
                />
            </div>

            {error && <p style={{ color: 'var(--red)', fontSize: '0.8rem', marginBottom: '15px' }}>❌ {error}</p>}

            <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-secondary btn-block" type="button" onClick={prevStep}>Atrás</button>
                <button
                    className="btn btn-primary btn-block"
                    type="button"
                    onClick={handleRegister}
                    disabled={loading || !form.username || !form.password}
                >
                    {loading ? '⏳ Creando...' : 'Crear Cuenta & Continuar →'}
                </button>
            </div>
        </div>
    )

    const renderStep4 = () => (
        <div className="animate-in">
            <h4 style={{ marginBottom: '15px' }}>📅 Agenda tu Reunión</h4>
            <div style={{ textAlign: 'center', padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', marginBottom: '20px' }}>
                <a
                    href="https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssM1U"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-block"
                    style={{ marginBottom: '15px' }}
                >
                    📅 Ver Calendario
                </a>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-secondary btn-block" type="button" onClick={prevStep}>Atrás</button>
                <button
                    className="btn btn-primary btn-block"
                    type="button"
                    onClick={handleSubmitOrder}
                    disabled={loading}
                >
                    {loading ? '⏳ Registrando...' : 'Finalizar Todo ✓'}
                </button>
            </div>
            {error && <p style={{ color: 'var(--red)', fontSize: '0.8rem', marginTop: '10px' }}>❌ {error}</p>}
        </div>
    )

    const renderSuccess = () => (
        <div className="order-success-msg animate-in" style={{ textAlign: 'center', padding: '30px' }}>
            <div style={{ fontSize: '3rem', marginBottom: '15px' }}>🚀</div>
            <h3>¡Felicidades!</h3>
            <p>Tu cuenta ha sido creada y tu pedido está en marcha.</p>
            <button className="btn btn-primary" style={{ marginTop: '24px' }} onClick={() => {
                if (isModal && onClose) onClose()
                else window.location.href = '/dashboard'
            }}>
                Ir al Panel
            </button>
        </div>
    )

    if (complete) return (
        <div className={isModal ? "order-form-modal" : "glass-card order-form"} style={isModal ? { padding: '30px' } : { padding: '40px' }}>
            {renderSuccess()}
        </div>
    )

    const formContent = (
        <div className={isModal ? "order-form-modal" : "glass-card order-form"} style={isModal ? { padding: '30px' } : { padding: '40px' }}>
            {isModal && (
                <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '1.5rem' }}>🚀 Paso {step} de 4</h3>
                    {onClose && (
                        <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.8rem', color: '#fff', cursor: 'pointer' }}>×</button>
                    )}
                </div>
            )}

            {renderStepper()}

            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
        </div>
    )

    if (isModal) return formContent

    return (
        <section className="section order-section" id="pedidos">
            <div className="order-form-container">
                {formContent}
            </div>
        </section>
    )
}
