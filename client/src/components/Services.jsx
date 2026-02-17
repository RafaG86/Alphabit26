export default function Services() {
    const steps = [
        {
            icon: '🔍',
            number: '01',
            title: 'Elige un Deal',
            description: 'Explora las oportunidades de inversión en equipos electromagnéticos para farmacéuticas. Cada deal muestra el equipo, el monto objetivo y el progreso de financiamiento.'
        },
        {
            icon: '💳',
            number: '02',
            title: 'Invierte vía Dollar App',
            description: 'Elige tu monto (mínimo $10 USD) y realiza el pago al Owner del deal a través de Dollar App. Sube tu comprobante de pago en la plataforma.'
        },
        {
            icon: '✅',
            number: '03',
            title: 'Verificación Manual',
            description: 'Un administrador verifica tu comprobante de pago. Una vez confirmado, tu inversión queda registrada oficialmente.'
        },
        {
            icon: '💰',
            number: '04',
            title: 'Recibe tu Ganancia',
            description: 'Al completarse la compra y venta del equipo, recibes tu inversión más un 5% de ganancia sobre el monto invertido.'
        }
    ]

    return (
        <section className="section" id="como-funciona">
            <h2 className="section-title">
                ¿Cómo <span className="gradient-text">Funciona</span>?
            </h2>
            <p className="section-subtitle">
                Inversión cooperativa simple, transparente y rentable. Solo 4 pasos.
            </p>
            <div className="services-grid">
                {steps.map((step, index) => (
                    <div key={index} className="glass-card service-card animate-in">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                            <span style={{
                                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                color: '#fff',
                                borderRadius: '8px',
                                padding: '4px 10px',
                                fontSize: '0.75rem',
                                fontWeight: 700
                            }}>PASO {step.number}</span>
                        </div>
                        <div className="service-icon">{step.icon}</div>
                        <h3>{step.title}</h3>
                        <p>{step.description}</p>
                    </div>
                ))}
            </div>

            <div style={{ textAlign: 'center', marginTop: '30px' }}>
                <div className="glass-card" style={{
                    display: 'inline-block',
                    padding: '20px 40px',
                    background: 'rgba(99, 102, 241, 0.1)',
                    border: '1px solid rgba(99, 102, 241, 0.3)'
                }}>
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>
                        ⚠️ <strong>Condición del Owner:</strong> Un owner no puede crear un nuevo deal hasta 3 meses después de su último deal.
                    </p>
                </div>
            </div>
        </section>
    )
}
