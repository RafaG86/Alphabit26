import { useState, useEffect } from 'react'

const API_URL = '/api/contact'

export default function MessagesView() {
    const [messages, setMessages] = useState([])
    const [loading, setLoading] = useState(true)

    const [selectedMessage, setSelectedMessage] = useState(null)

    useEffect(() => {
        fetchMessages()
    }, [])

    const fetchMessages = async () => {
        try {
            const res = await fetch(API_URL)
            const data = await res.json()
            setMessages(data.messages || [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const markAsRead = async (e, id) => {
        e && e.stopPropagation() // Prevent modal opening
        try {
            await fetch(`${API_URL}/${id}/read`, { method: 'PUT' })
            setMessages(msgs => msgs.map(m => m.id === id ? { ...m, read: 1 } : m))
        } catch (err) {
            console.error(err)
        }
    }

    const deleteMessage = async (e, id) => {
        e && e.stopPropagation() // Prevent modal opening
        if (!window.confirm('¿Eliminar este mensaje?')) return
        try {
            await fetch(`${API_URL}/${id}`, { method: 'DELETE' })
            setMessages(msgs => msgs.filter(m => m.id !== id))
            if (selectedMessage?.id === id) setSelectedMessage(null)
        } catch (err) {
            console.error(err)
        }
    }

    return (
        <div className="animate-in">
            <div className="dash-header">
                <h1>📩 Mensajes</h1>
                <p>Consultas recibidas desde el formulario web</p>
            </div>

            <div className="glass-card">
                {loading ? (
                    <p>Cargando...</p>
                ) : messages.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">📭</div>
                        <p>No hay mensajes nuevos</p>
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Fecha</th>
                                    <th>De</th>
                                    <th>Asunto</th>
                                    <th>Mensaje</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {messages.map(msg => (
                                    <tr
                                        key={msg.id}
                                        onClick={() => setSelectedMessage(msg)}
                                        style={{
                                            opacity: msg.read ? 0.6 : 1,
                                            transition: 'opacity 0.3s',
                                            cursor: 'pointer'
                                        }}
                                        className="message-row"
                                    >
                                        <td style={{ whiteSpace: 'nowrap', fontSize: 13, color: 'var(--text-muted)' }}>
                                            {new Date(msg.created_at).toLocaleDateString()}
                                        </td>
                                        <td>
                                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{msg.name}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{msg.email}</div>
                                        </td>
                                        <td style={{ fontWeight: msg.read ? 400 : 700, color: msg.read ? 'inherit' : 'var(--accent)' }}>
                                            {msg.read ? '' : '🔵 '}{msg.subject}
                                        </td>
                                        <td style={{ maxWidth: '300px' }}>
                                            <div style={{
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                fontSize: 13
                                            }}>
                                                {msg.message}
                                            </div>
                                        </td>
                                        <td style={{ display: 'flex', gap: 8 }}>
                                            {!msg.read && (
                                                <button
                                                    className="btn btn-secondary btn-sm"
                                                    onClick={(e) => markAsRead(e, msg.id)}
                                                    title="Marcar como leído"
                                                >
                                                    ✅
                                                </button>
                                            )}
                                            <button
                                                className="btn btn-secondary btn-sm"
                                                onClick={(e) => deleteMessage(e, msg.id)}
                                                title="Eliminar"
                                                style={{ color: 'var(--red)' }}
                                            >
                                                🗑
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Message Detail Modal */}
            {selectedMessage && (
                <div className="modal-backdrop" onClick={() => setSelectedMessage(null)} style={{ alignItems: 'flex-start', paddingTop: '100px' }}>
                    <DraggableModal
                        message={selectedMessage}
                        onClose={() => setSelectedMessage(null)}
                        onMarkRead={(e) => {
                            markAsRead(e, selectedMessage.id)
                            setSelectedMessage(prev => ({ ...prev, read: 1 }))
                        }}
                    />
                </div>
            )}
        </div>
    )
}

function DraggableModal({ message, onClose, onMarkRead }) {
    const [position, setPosition] = useState({ x: 0, y: 0 })
    const [isDragging, setIsDragging] = useState(false)
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

    const handleMouseDown = (e) => {
        setIsDragging(true)
        setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y })
    }

    const handleMouseMove = (e) => {
        if (isDragging) {
            setPosition({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            })
        }
    }

    const handleMouseUp = () => {
        setIsDragging(false)
    }

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove)
            window.addEventListener('mouseup', handleMouseUp)
        } else {
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('mouseup', handleMouseUp)
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('mouseup', handleMouseUp)
        }
    }, [isDragging])

    return (
        <div
            className="modal-content glass-card"
            onClick={e => e.stopPropagation()}
            style={{
                maxWidth: '650px',
                width: '90%',
                padding: '0',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                transform: `translate(${position.x}px, ${position.y}px)`,
                cursor: isDragging ? 'grabbing' : 'default',
                margin: '0 auto', // Initial centering
                position: 'relative' // Ensure transform works
            }}
        >
            <div
                className="modal-header"
                onMouseDown={handleMouseDown}
                style={{
                    background: 'linear-gradient(to right, rgba(255,255,255,0.03), transparent)',
                    padding: '1.5rem',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'grab'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        width: '40px', height: '40px',
                        borderRadius: '50%',
                        background: 'var(--primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.2rem',
                        boxShadow: '0 4px 12px rgba(108, 92, 231, 0.3)'
                    }}>
                        📩
                    </div>
                    <div>
                        <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Detalle del Mensaje</h3>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>ID: #{message.id}</span>
                    </div>
                </div>
                <button
                    className="close-btn"
                    onClick={onClose}
                    style={{ background: 'none', border: 'none', fontSize: '1.5rem', color: 'var(--text-muted)', cursor: 'pointer' }}
                >
                    ×
                </button>
            </div>

            <div className="modal-body" style={{ padding: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                    <div>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '4px' }}>De:</div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#fff' }}>{message.name}</div>
                        <div style={{ color: 'var(--accent)', fontSize: '0.95rem' }}>{message.email}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Enviado:</div>
                        <div style={{ fontSize: '0.95rem', color: '#fff' }}>
                            {new Date(message.created_at).toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            {new Date(message.created_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                    </div>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Asunto:</div>
                    <div style={{
                        fontSize: '1.1rem',
                        fontWeight: 500,
                        color: '#fff',
                        padding: '0.75rem 1rem',
                        background: 'rgba(255,255,255,0.03)',
                        borderRadius: '8px',
                        borderLeft: '3px solid var(--accent)'
                    }}>
                        {message.subject}
                    </div>
                </div>

                <div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Mensaje:</div>
                    <div style={{
                        background: 'rgba(20, 20, 30, 0.6)',
                        padding: '1.5rem',
                        borderRadius: '12px',
                        whiteSpace: 'pre-wrap',
                        lineHeight: '1.7',
                        color: 'var(--text-primary)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        maxHeight: '300px',
                        overflowY: 'auto'
                    }}>
                        {message.message}
                    </div>
                </div>
            </div>

            <div className="modal-footer" style={{
                padding: '1.5rem',
                borderTop: '1px solid rgba(255,255,255,0.05)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '12px',
                background: 'rgba(0,0,0,0.2)'
            }}>
                {!message.read && (
                    <button
                        className="btn btn-primary"
                        onClick={onMarkRead}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <span>✅</span> Marcar como Leído
                    </button>
                )}
                <button
                    className="btn btn-secondary"
                    onClick={onClose}
                >
                    Cerrar
                </button>
            </div>
        </div>
    )
}
