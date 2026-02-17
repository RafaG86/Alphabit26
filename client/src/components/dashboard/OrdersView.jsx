import { useState, useEffect } from 'react'

const API_URL = '/api'

const STATUS_MAP = {
    pendiente: 'Pendiente',
    pagado: 'Pagado',
    confirmado: 'Confirmado',
    en_proceso: 'En Proceso',
    enviado: 'Enviado',
    entregado: 'Entregado',
    cancelado: 'Cancelado'
}

export default function OrdersView() {
    const [orders, setOrders] = useState([])
    const [total, setTotal] = useState(0)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [loading, setLoading] = useState(true)
    const [selectedOrder, setSelectedOrder] = useState(null)

    useEffect(() => {
        fetchOrders()
    }, [search, statusFilter])

    const fetchOrders = async () => {
        setLoading(true)
        try {
            const params = new URLSearchParams()
            if (search) params.set('search', search)
            if (statusFilter) params.set('status', statusFilter)
            const res = await fetch(`${API_URL}/orders?${params}`)
            const data = await res.json()
            setOrders(data.orders || [])
            setTotal(data.total || 0)
        } catch (err) {
            console.error('Error:', err)
        } finally {
            setLoading(false)
        }
    }

    const updateStatus = async (id, status) => {
        try {
            const res = await fetch(`${API_URL}/orders/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            })
            if (res.ok) {
                fetchOrders()
                if (selectedOrder?.id === id) {
                    setSelectedOrder(prev => ({ ...prev, status }))
                }
            }
        } catch (err) {
            console.error('Error:', err)
        }
    }

    const deleteOrder = async (id) => {
        if (!window.confirm('¿Estás seguro de eliminar este pedido?')) return
        try {
            const res = await fetch(`${API_URL}/orders/${id}`, { method: 'DELETE' })
            if (res.ok) {
                fetchOrders()
                if (selectedOrder?.id === id) setSelectedOrder(null)
            }
        } catch (err) {
            console.error('Error:', err)
        }
    }

    return (
        <>
            <div className="dash-header">
                <h1>📦 Pedidos</h1>
                <p>Gestiona todos los pedidos recibidos ({total} total)</p>
            </div>

            {/* Toolbar */}
            <div className="orders-toolbar">
                <input
                    className="input-field"
                    placeholder="🔍 Buscar por nombre, email o producto..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />
                <select
                    className="input-field"
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                >
                    <option value="">Todos los estados</option>
                    {Object.entries(STATUS_MAP).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                    ))}
                </select>
            </div>

            {/* Table */}
            <div className="glass-card" style={{ overflow: 'auto' }}>
                {orders.length > 0 ? (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Cliente</th>
                                <th>Producto</th>
                                <th>Cant.</th>
                                <th>Total</th>
                                <th>Estado</th>
                                <th>Fuente</th>
                                <th>Fecha</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map(order => (
                                <tr key={order.id}>
                                    <td
                                        style={{ fontWeight: 600, color: 'var(--accent-secondary)', cursor: 'pointer' }}
                                        onClick={() => setSelectedOrder(order)}
                                    >
                                        #{order.id}
                                    </td>
                                    <td
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => setSelectedOrder(order)}
                                    >
                                        <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{order.customer_name}</div>
                                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{order.email || order.phone || '—'}</div>
                                    </td>
                                    <td>{order.product}</td>
                                    <td>{order.quantity}</td>
                                    <td style={{ fontWeight: 600 }}>${order.total_price?.toLocaleString()}</td>
                                    <td>
                                        <select
                                            className="input-field"
                                            value={order.status}
                                            onChange={e => updateStatus(order.id, e.target.value)}
                                            style={{
                                                padding: '6px 28px 6px 10px',
                                                fontSize: 12,
                                                minWidth: 130,
                                                borderColor: order.status === 'pagado' ? 'var(--green)' : 'initial'
                                            }}
                                        >
                                            {Object.entries(STATUS_MAP).map(([k, v]) => (
                                                <option key={k} value={k}>{v}</option>
                                            ))}
                                        </select>
                                    </td>
                                    <td>
                                        <span className={`badge badge-${order.status === 'pagado' ? 'shipped' : 'confirmed'}`}>{order.source.toUpperCase()}</span>
                                    </td>
                                    <td style={{ fontSize: 12 }}>{new Date(order.created_at).toLocaleDateString()}</td>
                                    <td>
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => deleteOrder(order.id)}
                                            style={{ color: 'var(--red)', fontSize: 12 }}
                                        >
                                            🗑
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="empty-state">
                        <div className="empty-state-icon">📦</div>
                        <p>{loading ? 'Cargando...' : 'No hay pedidos aún'}</p>
                    </div>
                )}
            </div>

            {/* Order Detail Modal */}
            {selectedOrder && (
                <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <h3 style={{ marginBottom: 4 }}>📦 Pedido #{selectedOrder.id}</h3>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span className={`order-status-dot ${selectedOrder.status}`}></span>
                                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                                        {STATUS_MAP[selectedOrder.status]}
                                    </span>
                                </div>
                            </div>
                            <button className="btn btn-secondary btn-sm" onClick={() => setSelectedOrder(null)}>✕</button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, margin: '24px 0', padding: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                            <div>
                                <label style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Cliente</label>
                                <div style={{ fontWeight: 600 }}>{selectedOrder.customer_name}</div>
                                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{selectedOrder.email || 'Sin email'}</div>
                                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{selectedOrder.phone || 'Sin teléfono'}</div>
                            </div>
                            <div>
                                <label style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Servicio</label>
                                <div style={{ fontWeight: 600 }}>{selectedOrder.product}</div>
                                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent-secondary)', marginTop: 4 }}>
                                    ${selectedOrder.total_price?.toLocaleString()}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Cantidad: {selectedOrder.quantity}</div>
                            </div>
                        </div>

                        <div style={{ marginBottom: 24 }}>
                            <label style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>Descripción del Proyecto / Notas</label>
                            <div style={{
                                padding: '16px',
                                background: 'rgba(255,255,255,0.03)',
                                borderRadius: '8px',
                                fontSize: 14,
                                lineHeight: '1.6',
                                borderLeft: '4px solid var(--primary)',
                                minHeight: '80px',
                                color: 'var(--text-primary)'
                            }}>
                                {selectedOrder.notes || 'El cliente no proporcionó notas adicionales.'}
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: 20 }}>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                Fecha: {new Date(selectedOrder.created_at).toLocaleString()} | Fuente: <span className="badge badge-confirmed" style={{ fontSize: 9 }}>{selectedOrder.source.toUpperCase()}</span>
                            </div>
                            <div style={{ display: 'flex', gap: 12 }}>
                                <button
                                    className="btn btn-secondary"
                                    onClick={() => deleteOrder(selectedOrder.id)}
                                    style={{ color: 'var(--red)' }}
                                >
                                    Eliminar
                                </button>
                                <button className="btn btn-primary" onClick={() => setSelectedOrder(null)}>
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

