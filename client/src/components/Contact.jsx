import { useState } from 'react'

export default function Contact() {
    const whatsappNumber = '573042629153'
    // const email = 'rafa.gzfr@gmail.com' // Unused in mailto now
    const [showModal, setShowModal] = useState(false)
    const [form, setForm] = useState({ name: '', email: '', message: '' })
    const [loading, setLoading] = useState(false)
    const [status, setStatus] = useState(null) // 'success' | 'error'

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setStatus(null)
        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            })
            const data = await res.json()
            if (res.ok) {
                setStatus('success')
                setForm({ name: '', email: '', message: '' })
                setTimeout(() => { setShowModal(false); setStatus(null); }, 3000)
            } else {
                setStatus('error')
            }
        } catch (err) {
            setStatus('error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <section className="section" id="contacto">
            <h2 className="section-title">
                <span className="gradient-text">Contáctanos</span>
            </h2>
            <p className="section-subtitle">
                Escríbenos por WhatsApp o Email y te respondemos al instante gracias a nuestra automatización inteligente.
            </p>
            <div className="contact-grid">
                <div className="glass-card contact-card animate-in">
                    <div className="contact-icon">💬</div>
                    <h3>WhatsApp</h3>
                    <p>Escríbenos al instante. Respuesta automática 24/7.</p>
                    <a
                        href={`https://wa.me/${whatsappNumber}?text=Hola%20AlphaBit!%20Me%20interesa%20hacer%20un%20pedido.`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-whatsapp"
                    >
                        💬 Abrir WhatsApp
                    </a>
                </div>
                <div className="glass-card contact-card animate-in">
                    <div className="contact-icon">📧</div>
                    <h3>Email</h3>
                    <p>Envíanos un correo y recibirás confirmación automática.</p>
                    <button
                        onClick={() => setShowModal(true)}
                        className="btn btn-email"
                    >
                        📧 Enviar Email
                    </button>
                </div>
            </div>

            {/* Email Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="glass-card modal-content" onClick={e => e.stopPropagation()}>
                        <button className="modal-close" onClick={() => setShowModal(false)}>×</button>

                        <div className="modal-header">
                            <h3>📧 Contáctanos</h3>
                            <p>Completa el formulario o agenda una reunión con nosotros.</p>
                        </div>

                        {status === 'success' ? (
                            <div className="order-success">
                                <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
                                <h3>¡Mensaje Enviado!</h3>
                                <p>Te responderemos a la brevedad posible.</p>
                                <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cerrar</button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="contact-form">
                                <div className="form-row">
                                    <div className="input-group">
                                        <label>Tu Nombre</label>
                                        <input
                                            type="text"
                                            className="input-field"
                                            placeholder="Ej. Juan Pérez"
                                            required
                                            value={form.name}
                                            onChange={e => setForm({ ...form, name: e.target.value })}
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label>Tu Email</label>
                                        <input
                                            type="email"
                                            className={`input-field ${form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ? 'input-error' : ''}`}
                                            placeholder="tucorreo@ejemplo.com"
                                            required
                                            value={form.email}
                                            onChange={e => setForm({ ...form, email: e.target.value })}
                                        />
                                        {form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) && (
                                            <span className="field-error-msg">⚠️ Formato inválido. Ej: nombre@correo.com</span>
                                        )}
                                    </div>
                                </div>

                                <div className="input-group">
                                    <label>Tipo de Solicitud</label>
                                    <select
                                        className="input-field"
                                        value={form.subject || 'Consulta General'}
                                        onChange={e => setForm({ ...form, subject: e.target.value })}
                                    >
                                        <option value="Consulta General">ℹ️ Consulta General</option>
                                        <option value="Cotización">💰 Solicitar Cotización</option>
                                        <option value="Soporte">🛠️ Soporte Técnico</option>
                                        <option value="Agendar Reunión">📅 Agendar Reunión</option>
                                    </select>
                                </div>

                                {form.subject === 'Agendar Reunión' && (
                                    <div className="meeting-alert">
                                        <p>✨ Para agendar una reunión, serás redirigido a nuestro calendario de Google.</p>
                                        <a
                                            href="https://calendar.google.com/calendar/r/eventedit?add=rafa.gzfr@gmail.com"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn btn-secondary btn-block"
                                            style={{ marginTop: '10px' }}
                                        >
                                            📅 Ir al Calendario Google
                                        </a>
                                    </div>
                                )}

                                <div className="input-group">
                                    <label>Detalle del Mensaje / Pedido</label>
                                    <textarea
                                        className="input-field"
                                        rows="4"
                                        placeholder="Cuéntanos más sobre tu proyecto o duda..."
                                        required={form.subject !== 'Agendar Reunión'}
                                        value={form.message}
                                        onChange={e => setForm({ ...form, message: e.target.value })}
                                    ></textarea>
                                </div>

                                {status === 'error' && <p className="error-msg">❌ Error al enviar. Intenta nuevamente.</p>}

                                <button
                                    type="submit"
                                    className="btn btn-primary btn-block"
                                    disabled={
                                        loading ||
                                        form.subject === 'Agendar Reunión' ||
                                        !form.name ||
                                        !form.email ||
                                        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ||
                                        (!form.message && form.subject !== 'Agendar Reunión')
                                    }
                                >
                                    {loading ? '⏳ Enviando...' : '🚀 Enviar Mensaje'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </section>
    )
}
