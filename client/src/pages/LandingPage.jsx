import React, { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Services from '../components/Services'
import InvestForm from '../components/InvestForm'
import Contact from '../components/Contact'
import Footer from '../components/Footer'
import './LandingPage.css'

const API = 'http://localhost:3001/api'

export default function LandingPage() {
    const [deals, setDeals] = useState([])
    const [selectedDeal, setSelectedDeal] = useState(null)
    const [loading, setLoading] = useState(true)

    const fetchDeals = () => {
        setLoading(true)
        fetch(`${API}/deals?status=open`)
            .then(res => res.json())
            .then(data => {
                setDeals(data.deals || [])
            })
            .catch(err => console.error('Error loading deals:', err))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        fetchDeals()
    }, [])

    const handleInvestSuccess = () => {
        fetchDeals() // Refresh deals after investment
    }

    return (
        <div className="landing-page">
            <Navbar />
            <Hero />

            {/* How It Works */}
            <Services />

            {/* Active Deals */}
            <section id="deals" className="services-section">
                <div className="section-header">
                    <h2>Oportunidades de <span className="gradient-text">Inversión</span></h2>
                    <p className="section-desc">Deals activos en equipos electromagnéticos para farmacéuticas en EEUU.</p>
                </div>

                {loading ? (
                    <div style={{ textAlign: 'center', padding: '40px' }}>
                        <div style={{ fontSize: '2rem' }}>⏳</div>
                        <p style={{ color: 'var(--text-muted)' }}>Cargando oportunidades...</p>
                    </div>
                ) : deals.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px' }}>
                        <div style={{ fontSize: '3rem', marginBottom: '15px' }}>🔒</div>
                        <h3>No hay deals activos</h3>
                        <p style={{ color: 'var(--text-muted)' }}>Vuelve pronto — nuevas oportunidades se publican regularmente.</p>
                    </div>
                ) : (
                    <div className="services-grid">
                        {deals.map(deal => {
                            const percent = deal.percent_funded || 0
                            const remaining = deal.target_amount - deal.funded_amount
                            return (
                                <div key={deal.id} className="service-card glass-card" style={{ cursor: 'pointer' }} onClick={() => setSelectedDeal(deal)}>
                                    {/* Category badge */}
                                    <div style={{
                                        display: 'inline-block',
                                        background: 'rgba(99, 102, 241, 0.2)',
                                        color: '#a5b4fc',
                                        padding: '3px 10px',
                                        borderRadius: '20px',
                                        fontSize: '0.7rem',
                                        fontWeight: 600,
                                        marginBottom: '10px'
                                    }}>{deal.category || 'Equipo'}</div>

                                    <h3 style={{ fontSize: '1.1rem', marginBottom: '5px' }}>{deal.equipment_name}</h3>
                                    <p className="service-desc" style={{ fontSize: '0.8rem', marginBottom: '8px' }}>{deal.vendor}</p>

                                    {/* Price */}
                                    <div className="service-price" style={{ fontSize: '1.3rem', marginBottom: '10px' }}>
                                        ${deal.target_amount?.toLocaleString()} <small>USD</small>
                                    </div>

                                    {/* Progress Bar */}
                                    <div style={{ marginBottom: '8px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '5px' }}>
                                            <span style={{ color: 'var(--text-muted)' }}>Financiado</span>
                                            <span style={{ color: percent >= 75 ? '#4ade80' : '#a5b4fc', fontWeight: 600 }}>{percent}%</span>
                                        </div>
                                        <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '10px', height: '8px', overflow: 'hidden' }}>
                                            <div style={{
                                                background: percent >= 100
                                                    ? 'linear-gradient(90deg, #22c55e, #4ade80)'
                                                    : 'linear-gradient(90deg, #6366f1, #8b5cf6)',
                                                height: '100%',
                                                width: `${percent}%`,
                                                borderRadius: '10px',
                                                transition: 'width 0.5s ease'
                                            }} />
                                        </div>
                                    </div>

                                    {/* Stats */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                                        <span>👥 {deal.investor_count} inversores</span>
                                        <span>💰 ${remaining.toLocaleString()} disponible</span>
                                    </div>

                                    {/* Owner info */}
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                                        🏷️ Owner: <strong>{deal.owner_name}</strong>
                                    </div>

                                    <button className="btn btn-primary btn-block btn-sm">
                                        Invertir Ahora →
                                    </button>
                                </div>
                            )
                        })}
                    </div>
                )}
            </section>

            {/* Investment Modal */}
            {selectedDeal && (
                <div className="modal-backdrop" onClick={() => setSelectedDeal(null)} style={{ zIndex: 2000 }}>
                    <div
                        className="modal-content glass-card"
                        onClick={e => e.stopPropagation()}
                        style={{
                            maxWidth: '550px',
                            width: '90%',
                            padding: '0',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                            maxHeight: '90vh',
                            overflowY: 'auto'
                        }}
                    >
                        <InvestForm
                            deal={selectedDeal}
                            isModal={true}
                            onClose={() => setSelectedDeal(null)}
                            onSuccess={handleInvestSuccess}
                        />
                    </div>
                </div>
            )}

            <Contact />
            <Footer />
        </div>
    )
}
