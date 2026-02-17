import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'

export default function SessionsView() {
    const { authFetch } = useAuth()
    const [sessions, setSessions] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchSessions()
    }, [])

    const fetchSessions = async () => {
        try {
            const res = await authFetch('/api/users/sessions')
            const data = await res.json()
            setSessions(data.sessions || [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const revokeSession = async (id) => {
        if (!window.confirm('¿Cerrar esta sesión remota?')) return
        try {
            await authFetch(`/api/users/sessions/${id}`, { method: 'DELETE' })
            setSessions(s => s.filter(session => session.id !== id))
        } catch (err) {
            console.error(err)
        }
    }

    const parseUserAgent = (ua) => {
        if (!ua) return { browser: 'Desconocido', os: 'Desconocido' }

        let browser = 'Navegador'
        if (ua.includes('Chrome')) browser = 'Chrome'
        else if (ua.includes('Firefox')) browser = 'Firefox'
        else if (ua.includes('Safari')) browser = 'Safari'
        else if (ua.includes('Edge')) browser = 'Edge'

        let os = 'Sistema'
        if (ua.includes('Windows')) os = 'Windows'
        else if (ua.includes('Mac')) os = 'macOS'
        else if (ua.includes('Linux')) os = 'Linux'
        else if (ua.includes('Android')) os = 'Android'
        else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS'

        return { browser, os }
    }

    const formatDate = (dateStr) => {
        const date = new Date(dateStr)
        return date.toLocaleDateString('es-ES', {
            weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        })
    }

    return (
        <div className="animate-in">
            <div className="dash-header">
                <h1>🔐 Sesiones Activas</h1>
                <p>Administra tus dispositivos conectados. Máximo 2 sesiones simultáneas.</p>
            </div>

            <div className="glass-card" style={{ padding: '24px' }}>
                {loading ? (
                    <p>Cargando...</p>
                ) : sessions.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">🔒</div>
                        <p>No hay sesiones activas</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {sessions.map(session => {
                            const { browser, os } = parseUserAgent(session.user_agent)
                            return (
                                <div
                                    key={session.id}
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: '20px',
                                        borderRadius: '12px',
                                        background: session.is_current
                                            ? 'linear-gradient(135deg, rgba(108,92,231,0.15), rgba(0,206,201,0.1))'
                                            : 'rgba(255,255,255,0.03)',
                                        border: session.is_current
                                            ? '1px solid rgba(108,92,231,0.3)'
                                            : '1px solid rgba(255,255,255,0.05)',
                                        transition: 'all 0.2s ease'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                        <div style={{
                                            fontSize: '2rem',
                                            width: '50px',
                                            height: '50px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            borderRadius: '12px',
                                            background: 'rgba(255,255,255,0.05)'
                                        }}>
                                            {os === 'Windows' ? '💻' : os === 'macOS' ? '🍎' : os === 'Android' ? '📱' : os === 'iOS' ? '📱' : '🖥️'}
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '1.05rem', color: '#fff', marginBottom: '4px' }}>
                                                {browser} en {os}
                                                {session.is_current && (
                                                    <span style={{
                                                        marginLeft: '10px',
                                                        padding: '2px 10px',
                                                        borderRadius: '12px',
                                                        background: 'var(--primary)',
                                                        fontSize: '0.75rem',
                                                        color: '#fff'
                                                    }}>
                                                        Este dispositivo
                                                    </span>
                                                )}
                                            </div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                                IP: {session.ip_address || 'Desconocida'}
                                            </div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                                Conectado: {formatDate(session.created_at)} · Última actividad: {formatDate(session.last_active)}
                                            </div>
                                        </div>
                                    </div>

                                    {!session.is_current && (
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => revokeSession(session.id)}
                                            style={{ color: 'var(--red)', whiteSpace: 'nowrap' }}
                                        >
                                            🚫 Cerrar Sesión
                                        </button>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}
