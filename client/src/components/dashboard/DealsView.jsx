import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import InvestForm from '../InvestForm'

const API = 'http://localhost:3001/api'

export default function DealsView() {
    const { user } = useAuth()
    const [deals, setDeals] = useState([])
    const [equipment, setEquipment] = useState([])
    const [loading, setLoading] = useState(true)
    const [showCreate, setShowCreate] = useState(false)
    const [selectedDeal, setSelectedDeal] = useState(null)
    const [form, setForm] = useState({ equipment_id: '', title: '', description: '', payment_instructions: '' })
    const [error, setError] = useState('')
    const [isNewProduct, setIsNewProduct] = useState(false)
    const [newEquip, setNewEquip] = useState({ name: '', vendor: '', target_price: '', category: '', description: '', type: 'product', location: '', carrier: '' })
    const [creatingEquip, setCreatingEquip] = useState(false)
    const [editDeal, setEditDeal] = useState(null)
    const [editForm, setEditForm] = useState({ title: '', description: '', equipment_id: '', payment_instructions: '' })
    const [investDeal, setInvestDeal] = useState(null)
    const [sellDeal, setSellDeal] = useState(null)
    const [salePrice, setSalePrice] = useState('')
    const [sellResult, setSellResult] = useState(null)

    useEffect(() => {
        fetchDeals()
        fetchEquipment()
    }, [])

    const fetchDeals = async () => {
        setLoading(true)
        try {
            const res = await fetch(`${API}/deals`)
            const data = await res.json()
            setDeals(data.deals || [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const fetchEquipment = async () => {
        try {
            const res = await fetch(`${API}/equipment`)
            const data = await res.json()
            setEquipment(data.equipment || [])
        } catch (err) {
            console.error(err)
        }
    }

    const handleCreateEquipment = async () => {
        setCreatingEquip(true)
        setError('')
        try {
            if (!newEquip.name || !newEquip.target_price) throw new Error('Nombre y precio son obligatorios')
            const res = await fetch(`${API}/equipment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...newEquip, target_price: parseFloat(newEquip.target_price) })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            // Auto-select the newly created equipment
            await fetchEquipment()
            setForm({ ...form, equipment_id: String(data.id) })
            setIsNewProduct(false)
            setNewEquip({ name: '', vendor: '', target_price: '', category: '', description: '', type: 'product', location: '', carrier: '' })
            return data
        } catch (err) {
            setError(err.message)
            return null
            setCreatingEquip(false)
        }
    }

    const resetCooldown = async () => {
        if (!confirm('¿Permitir crear un nuevo deal inmediatamente?')) return
        try {
            const res = await fetch(`${API}/users/${user.id}/reset-cooldown`, { method: 'POST' })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            setError('')
            alert(data.message)
        } catch (err) {
            setError(err.message)
        }
    }

    const handleCreate = async () => {
        setError('')
        try {
            // If in new product mode, create equipment first
            let equipId = form.equipment_id
            if (isNewProduct) {
                const created = await handleCreateEquipment()
                if (!created) return
                equipId = String(created.id)
            }

            const res = await fetch(`${API}/deals`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    owner_id: user.id,
                    equipment_id: parseInt(equipId),
                    title: form.title,
                    description: form.description,
                    payment_instructions: form.payment_instructions
                })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            setShowCreate(false)
            setForm({ equipment_id: '', title: '', description: '', payment_instructions: '' })
            setIsNewProduct(false)
            setNewEquip({ name: '', vendor: '', target_price: '', category: '', description: '', type: 'product', location: '', carrier: '' })
            fetchDeals()
        } catch (err) {
            setError(err.message)
        }
    }

    const handleEdit = (deal) => {
        setEditDeal(deal)
        setEditForm({
            title: deal.title,
            description: deal.description || '',
            equipment_id: String(deal.equipment_id),
            payment_instructions: deal.payment_instructions || ''
        })
    }

    const handleSaveEdit = async () => {
        setError('')
        try {
            const res = await fetch(`${API}/deals/${editDeal.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    equipment_id: parseInt(editForm.equipment_id),
                    title: editForm.title,
                    description: editForm.description,
                    payment_instructions: editForm.payment_instructions
                })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            setEditDeal(null)
            fetchDeals()
        } catch (err) {
            setError(err.message)
        }
    }

    const handlePurchase = async (dealId) => {
        if (!confirm('¿Confirmar la compra del equipo?')) return
        try {
            const res = await fetch(`${API}/deals/${dealId}/purchase`, { method: 'PATCH' })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            alert(data.message)
            fetchDeals()
        } catch (err) {
            alert(err.message)
        }
    }

    const handleSell = async () => {
        setError('')
        try {
            const res = await fetch(`${API}/deals/${sellDeal.id}/sell`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sale_price: parseFloat(salePrice) })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            setSellResult(data)
            fetchDeals()
        } catch (err) {
            setError(err.message)
        }
    }

    const handleDelete = async (dealId) => {
        if (!confirm('¿Eliminar este deal? Esta acción no se puede deshacer.')) return
        try {
            const res = await fetch(`${API}/deals/${dealId}`, { method: 'DELETE' })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            fetchDeals()
        } catch (err) {
            alert(err.message)
        }
    }

    const handleStatusChange = async (dealId, status) => {
        try {
            await fetch(`${API}/deals/${dealId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            })
            fetchDeals()
        } catch (err) {
            console.error(err)
        }
    }

    const handleDistribute = async (dealId) => {
        if (!confirm('¿Distribuir ganancias a los inversores? Esto habilitará sus pagos.')) return
        try {
            const res = await fetch(`${API}/deals/${dealId}/distribute`, { method: 'POST' })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)
            alert(data.message)
            fetchDeals()
        } catch (err) {
            alert(err.message)
        }
    }

    const handleVerifyPayment = async (investmentId, status, userId) => {
        if (!confirm(`¿Estás seguro de marcar este pago como ${status}?`)) return
        try {
            const res = await fetch(`${API}/investments/${investmentId}/verify`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    payment_status: status,
                    verified_by: user.id
                })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)

            // Update selected deal investors list locally to reflect change
            const updatedInvestors = selectedDeal.investors.map(inv =>
                inv.id === investmentId ? { ...inv, payment_status: status } : inv
            )
            setSelectedDeal({ ...selectedDeal, investors: updatedInvestors })
            fetchDeals() // Refresh main list too
        } catch (err) {
            alert(err.message)
        }
    }

    const statusColors = {
        open: '#6366f1',
        funded: '#f59e0b',
        purchased: '#3b82f6',
        sold: '#22c55e',
        completed: '#22c55e',
        cancelled: '#ef4444'
    }

    const statusLabels = {
        open: 'Abierto',
        funded: '💰 Financiado',
        purchased: '📦 Comprado',
        sold: '✅ Vendido',
        completed: '✅ Completado',
        cancelled: 'Cancelado'
    }

    const canCreateDeal = isNewProduct
        ? (newEquip.name && newEquip.target_price && form.title)
        : (form.equipment_id && form.title)

    return (
        <div style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2>📦 Gestión de Deals</h2>
                <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
                    {showCreate ? '✕ Cerrar' : '+ Crear Deal'}
                </button>
            </div>

            {/* Create Deal Form */}
            {showCreate && (
                <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
                    <h3 style={{ marginBottom: '15px' }}>Nuevo Deal</h3>
                    {error && (
                        <div style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <span>❌ {error}</span>
                            {error.includes('3 meses') && (
                                <button
                                    onClick={resetCooldown}
                                    className="btn btn-sm"
                                    style={{ background: 'var(--blue)', color: 'white', border: 'none', padding: '4px 8px', fontSize: '0.75rem', borderRadius: '4px', cursor: 'pointer' }}
                                >
                                    🔓 Liberar Ahora
                                </button>
                            )}
                        </div>
                    )}

                    {/* Toggle: Select Existing vs Create New */}
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '15px' }}>
                        <button
                            className={`btn btn-sm ${!isNewProduct ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setIsNewProduct(false)}
                            style={{ fontSize: '0.8rem' }}
                        >
                            📋 Seleccionar de lista
                        </button>
                        <button
                            className={`btn btn-sm ${isNewProduct ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setIsNewProduct(true)}
                            style={{ fontSize: '0.8rem' }}
                        >
                            ➕ Nuevo Producto
                        </button>
                    </div>

                    {/* Equipment Selection */}
                    {!isNewProduct ? (
                        <div className="input-group">
                            <label>Equipo *</label>
                            <select
                                className="input-field"
                                value={form.equipment_id}
                                onChange={e => setForm({ ...form, equipment_id: e.target.value })}
                            >
                                <option value="">Seleccionar equipo...</option>
                                {equipment.map(eq => (
                                    <option key={eq.id} value={eq.id}>
                                        {eq.name} — ${eq.target_price.toLocaleString()} USD ({eq.vendor})
                                    </option>
                                ))}
                            </select>
                        </div>
                    ) : (
                        <div style={{
                            background: 'rgba(99, 102, 241, 0.08)',
                            border: '1px solid rgba(99, 102, 241, 0.2)',
                            borderRadius: '12px',
                            padding: '15px',
                            marginBottom: '10px'
                        }}>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: '#a5b4fc' }}>🔧 Datos del Nuevo Producto</h4>

                            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                                {['product', 'good', 'service'].map(type => (
                                    <label key={type} style={{
                                        flex: 1,
                                        cursor: 'pointer',
                                        padding: '10px',
                                        borderRadius: '8px',
                                        border: `1px solid ${newEquip.type === type ? '#6366f1' : 'rgba(255,255,255,0.1)'}`,
                                        background: newEquip.type === type ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                                        textAlign: 'center',
                                        fontSize: '0.85rem'
                                    }}>
                                        <input
                                            type="radio"
                                            name="type"
                                            value={type}
                                            checked={newEquip.type === type}
                                            onChange={e => setNewEquip({ ...newEquip, type: e.target.value })}
                                            style={{ display: 'none' }}
                                        />
                                        {type === 'product' ? '📦 Producto' : type === 'good' ? '🏭 Bien' : '🛠️ Servicio'}
                                    </label>
                                ))}
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div className="input-group" style={{ margin: 0 }}>
                                    <label style={{ fontSize: '0.8rem' }}>Nombre *</label>
                                    <input
                                        className="input-field"
                                        value={newEquip.name}
                                        onChange={e => setNewEquip({ ...newEquip, name: e.target.value })}
                                        placeholder="Ej: MagPulse RF-5000"
                                    />
                                </div>
                                <div className="input-group" style={{ margin: 0 }}>
                                    <label style={{ fontSize: '0.8rem' }}>Vendedor (Vendor)</label>
                                    <input
                                        className="input-field"
                                        value={newEquip.vendor}
                                        onChange={e => setNewEquip({ ...newEquip, vendor: e.target.value })}
                                        placeholder="Ej: PharmaTech Inc (USA)"
                                    />
                                </div>
                                <div className="input-group" style={{ margin: 0 }}>
                                    <label style={{ fontSize: '0.8rem' }}>Precio Objetivo (USD) *</label>
                                    <input
                                        className="input-field"
                                        type="number"
                                        min="1"
                                        step="0.01"
                                        value={newEquip.target_price}
                                        onChange={e => setNewEquip({ ...newEquip, target_price: e.target.value })}
                                        placeholder="Ej: 15000"
                                    />
                                </div>
                                <div className="input-group" style={{ margin: 0 }}>
                                    <label style={{ fontSize: '0.8rem' }}>Categoría</label>
                                    <input
                                        className="input-field"
                                        value={newEquip.category}
                                        onChange={e => setNewEquip({ ...newEquip, category: e.target.value })}
                                        placeholder="Ej: Esterilización, Mezclado..."
                                    />
                                </div>
                                <div className="input-group" style={{ margin: 0 }}>
                                    <label style={{ fontSize: '0.8rem' }}>Ubicación</label>
                                    <input
                                        className="input-field"
                                        value={newEquip.location}
                                        onChange={e => setNewEquip({ ...newEquip, location: e.target.value })}
                                        placeholder="Ej: Bodega Central, Piso 2..."
                                    />
                                </div>
                                <div className="input-group" style={{ margin: 0 }}>
                                    <label style={{ fontSize: '0.8rem' }}>Transportadora</label>
                                    <input
                                        className="input-field"
                                        value={newEquip.carrier}
                                        onChange={e => setNewEquip({ ...newEquip, carrier: e.target.value })}
                                        placeholder="Ej: DHL, FedEx, Local..."
                                    />
                                </div>
                            </div>
                            <div className="input-group" style={{ margin: '10px 0 0 0' }}>
                                <label style={{ fontSize: '0.8rem' }}>Descripción del Equipo</label>
                                <textarea
                                    className="input-field"
                                    value={newEquip.description}
                                    onChange={e => setNewEquip({ ...newEquip, description: e.target.value })}
                                    placeholder="Descripción técnica del equipo..."
                                    rows={2}
                                />
                            </div>
                        </div>
                    )}

                    <div className="input-group">
                        <label>Título del Deal *</label>
                        <input
                            className="input-field"
                            value={form.title}
                            onChange={e => setForm({ ...form, title: e.target.value })}
                            placeholder="Ej: Compra MagPulse RF-3200 para laboratorio XYZ"
                        />
                    </div>

                    <div className="input-group">
                        <label>Descripción del Deal</label>
                        <textarea
                            className="input-field"
                            value={form.description}
                            onChange={e => setForm({ ...form, description: e.target.value })}
                            placeholder="Detalles adicionales del deal..."
                            rows={3}
                        />
                    </div>

                    <div className="input-group">
                        <label>Instrucciones de Pago (Opcional)</label>
                        <textarea
                            className="input-field"
                            value={form.payment_instructions}
                            onChange={e => setForm({ ...form, payment_instructions: e.target.value })}
                            placeholder="Ej: Transferir a Cuenta Bancaria XYZ, Enviar comprobante a email..."
                            rows={3}
                        />
                    </div>

                    <button
                        className="btn btn-primary"
                        onClick={handleCreate}
                        disabled={!canCreateDeal || creatingEquip}
                    >
                        {creatingEquip ? '⏳ Creando producto...' : 'Crear Deal'}
                    </button>
                </div>
            )}

            {/* Sold Deals Alert Banner */}
            {deals.filter(d => d.status === 'sold').map(deal => (
                <div key={`alert-${deal.id}`} className="glass-card" style={{
                    padding: '20px',
                    marginBottom: '15px',
                    border: '1px solid rgba(139, 92, 246, 0.4)',
                    background: 'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(124,58,237,0.1))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '15px'
                }}>
                    <div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '5px' }}>
                            🎉 ¡{deal.equipment_name} fue vendido!
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                            Precio de venta: <strong style={{ color: '#4ade80' }}>${deal.sale_price?.toLocaleString()}</strong> —
                            {deal.investor_count} inversores esperan su ganancia.
                            {deal.admin_commission > 0 && (
                                <span style={{ marginLeft: '10px', color: '#f59e0b' }}>
                                    | Comisión Admin (2.5%): <strong>${deal.admin_commission?.toFixed(2)}</strong>
                                </span>
                            )}
                        </div>
                    </div>
                    <button
                        className="btn"
                        style={{
                            background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
                            padding: '12px 25px',
                            fontSize: '1rem',
                            fontWeight: 700,
                            borderRadius: '12px',
                            boxShadow: '0 4px 15px rgba(139,92,246,0.4)',
                            whiteSpace: 'nowrap'
                        }}
                        onClick={() => handleDistribute(deal.id)}
                    >
                        💸 Distribuir Ganancia
                    </button>
                </div>
            ))}

            {/* Deals Table */}
            {loading ? (
                <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>⏳ Cargando...</p>
            ) : deals.length === 0 ? (
                <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
                    <p style={{ fontSize: '2rem' }}>📭</p>
                    <p style={{ color: 'var(--text-muted)' }}>No hay deals creados aún.</p>
                </div>
            ) : (
                <div style={{ overflowX: 'auto' }}>
                    <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr>
                                <th style={thStyle}>ID</th>
                                <th style={thStyle}>Equipo</th>
                                <th style={thStyle}>Owner</th>
                                <th style={thStyle}>Meta</th>
                                <th style={thStyle}>Progreso</th>
                                <th style={thStyle}>Inversores</th>
                                <th style={thStyle}>Estado</th>
                                <th style={thStyle}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {deals.map(deal => (
                                <tr key={deal.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <td style={tdStyle}>#{deal.id}</td>
                                    <td style={tdStyle}>
                                        <strong>{deal.equipment_name}</strong>
                                        <br />
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{deal.vendor}</span>
                                    </td>
                                    <td style={tdStyle}>{deal.owner_name}</td>
                                    <td style={tdStyle}>${deal.target_amount?.toLocaleString()}</td>
                                    <td style={tdStyle}>
                                        <div style={{ minWidth: '100px' }}>
                                            <div style={{ fontSize: '0.8rem', marginBottom: '3px' }}>
                                                ${deal.funded_amount?.toLocaleString()} ({deal.percent_funded}%)
                                            </div>
                                            <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '5px', height: '6px', overflow: 'hidden' }}>
                                                <div style={{
                                                    background: deal.percent_funded >= 100 ? '#4ade80' : '#6366f1',
                                                    height: '100%',
                                                    width: `${deal.percent_funded}%`,
                                                    borderRadius: '5px'
                                                }} />
                                            </div>
                                        </div>
                                    </td>
                                    <td style={tdStyle}>{deal.investor_count}</td>
                                    <td style={tdStyle}>
                                        <span style={{
                                            background: `${statusColors[deal.status]}20`,
                                            color: statusColors[deal.status],
                                            padding: '3px 10px',
                                            borderRadius: '20px',
                                            fontSize: '0.75rem',
                                            fontWeight: 600
                                        }}>
                                            {statusLabels[deal.status]}
                                        </span>
                                    </td>
                                    <td style={tdStyle}>
                                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                                            <button
                                                className="btn btn-sm"
                                                style={{ fontSize: '0.7rem', padding: '4px 8px' }}
                                                onClick={() => setSelectedDeal(selectedDeal?.id === deal.id ? null : deal)}
                                            >
                                                {selectedDeal?.id === deal.id ? '▲ Cerrar' : '▼ Detalle'}
                                            </button>

                                            {/* Edit & Delete: only if no investors */}
                                            {deal.investor_count === 0 && deal.status === 'open' && (
                                                <>
                                                    <button
                                                        className="btn btn-sm"
                                                        style={{ fontSize: '0.7rem', padding: '4px 8px', background: '#6366f1' }}
                                                        onClick={() => handleEdit(deal)}
                                                    >
                                                        ✏️ Editar
                                                    </button>
                                                    <button
                                                        className="btn btn-sm"
                                                        style={{ fontSize: '0.7rem', padding: '4px 8px', background: '#ef4444' }}
                                                        onClick={() => handleDelete(deal.id)}
                                                    >
                                                        🗑️ Eliminar
                                                    </button>
                                                </>
                                            )}

                                            {deal.status === 'open' && deal.funded_amount < deal.target_amount && (
                                                <button
                                                    className="btn btn-sm"
                                                    style={{ fontSize: '0.7rem', padding: '4px 8px', background: 'linear-gradient(135deg, #22c55e, #16a34a)' }}
                                                    onClick={() => setInvestDeal(deal)}
                                                >
                                                    💰 Invertir
                                                </button>
                                            )}

                                            {deal.status === 'open' && deal.investor_count > 0 && (
                                                <button
                                                    className="btn btn-sm"
                                                    style={{ fontSize: '0.7rem', padding: '4px 8px', background: '#ef4444' }}
                                                    onClick={() => handleStatusChange(deal.id, 'cancelled')}
                                                >
                                                    Cancelar
                                                </button>
                                            )}

                                            {/* Comprar: when fully funded */}
                                            {(deal.status === 'funded' || (deal.status === 'open' && deal.funded_amount >= deal.target_amount)) && (
                                                <button
                                                    className="btn btn-sm"
                                                    style={{ fontSize: '0.7rem', padding: '4px 8px', background: 'linear-gradient(135deg, #3b82f6, #2563eb)' }}
                                                    onClick={() => handlePurchase(deal.id)}
                                                >
                                                    🛒 Comprar
                                                </button>
                                            )}

                                            {/* Vender: after purchase */}
                                            {deal.status === 'purchased' && (
                                                <button
                                                    className="btn btn-sm"
                                                    style={{ fontSize: '0.7rem', padding: '4px 8px', background: 'linear-gradient(135deg, #22c55e, #16a34a)' }}
                                                    onClick={() => { setSellDeal(deal); setSalePrice(''); setSellResult(null); setError('') }}
                                                >
                                                    💲 Vender
                                                </button>
                                            )}

                                            {/* Distribuir: after sold */}
                                            {deal.status === 'sold' && (
                                                <button
                                                    className="btn btn-sm"
                                                    style={{ fontSize: '0.7rem', padding: '4px 8px', background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)' }}
                                                    onClick={() => handleDistribute(deal.id)}
                                                >
                                                    💸 Distribuir
                                                </button>
                                            )}

                                            {(deal.status === 'completed' || deal.status === 'sold') && deal.sale_price && (
                                                <span style={{ fontSize: '0.7rem', color: '#4ade80', fontWeight: 600 }}>
                                                    Vendido: ${deal.sale_price?.toLocaleString()}
                                                </span>
                                            )}

                                            {/* Legacy completed button - remove, now handled by sell flow */}
                                            {false && deal.status === 'funded' && (
                                                <button
                                                    className="btn btn-sm"
                                                    style={{ fontSize: '0.7rem', padding: '4px 8px', background: '#22c55e' }}
                                                    onClick={() => handleStatusChange(deal.id, 'completed')}
                                                >
                                                    Completar
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Investor Detail Panel */}
            {selectedDeal && (
                <div className="glass-card" style={{ padding: '20px', marginTop: '15px' }}>
                    <h3>👥 Inversores — {selectedDeal.title}</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '15px' }}>
                        {selectedDeal.description || 'Sin descripción'}
                    </p>

                    {selectedDeal.investors?.length > 0 ? (
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr>
                                    <th style={thStyle}>Inversor</th>
                                    <th style={thStyle}>Monto</th>
                                    <th style={thStyle}>Ganancia (5%)</th>
                                    <th style={thStyle}>Pago</th>
                                    <th style={thStyle}>Comprobante</th>
                                    <th style={thStyle}>Fecha</th>
                                    <th style={thStyle}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {selectedDeal.investors.map(inv => (
                                    <tr key={inv.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <td style={tdStyle}>{inv.full_name || inv.username}</td>
                                        <td style={tdStyle}>${inv.amount?.toLocaleString()}</td>
                                        <td style={{ ...tdStyle, color: '#4ade80' }}>+${inv.profit?.toFixed(2)}</td>
                                        <td style={tdStyle}>
                                            <span style={{
                                                color: inv.payment_status === 'verified' ? '#4ade80' : inv.payment_status === 'rejected' ? '#ef4444' : '#f59e0b',
                                                fontWeight: 600,
                                                fontSize: '0.8rem'
                                            }}>
                                                {inv.payment_status === 'verified' ? '✅' : inv.payment_status === 'rejected' ? '❌' : '⏳'} {inv.payment_status}
                                            </span>
                                        </td>
                                        <td style={tdStyle}>
                                            {inv.payment_proof ? (
                                                <a href={`http://localhost:3001${inv.payment_proof}`} target="_blank" rel="noreferrer" style={{ color: '#6366f1', fontSize: '0.8rem' }}>
                                                    📎 Ver
                                                </a>
                                            ) : '-'}
                                        </td>
                                        <td style={tdStyle}>{new Date(inv.created_at).toLocaleDateString()}</td>
                                        <td style={tdStyle}>
                                            {inv.payment_status === 'pending' && user.id === selectedDeal.owner_id && (
                                                <div style={{ display: 'flex', gap: '5px' }}>
                                                    <button
                                                        onClick={() => handleVerifyPayment(inv.id, 'verified', inv.user_id)}
                                                        className="btn btn-sm"
                                                        style={{ background: '#22c55e', padding: '2px 8px', fontSize: '0.7rem' }}
                                                    >
                                                        ✅ Aprobar
                                                    </button>
                                                    <button
                                                        onClick={() => handleVerifyPayment(inv.id, 'rejected', inv.user_id)}
                                                        className="btn btn-sm"
                                                        style={{ background: '#ef4444', padding: '2px 8px', fontSize: '0.7rem' }}
                                                    >
                                                        ❌ Rechazar
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>Sin inversores aún.</p>
                    )}
                </div>
            )}

            {/* Invest Modal */}
            {investDeal && (
                <div className="modal-backdrop" onClick={() => setInvestDeal(null)} style={{ zIndex: 2000 }}>
                    <div
                        className="modal-content glass-card"
                        onClick={e => e.stopPropagation()}
                        style={{
                            maxWidth: '550px', width: '90%', padding: '0',
                            border: '1px solid rgba(255,255,255,0.1)',
                            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
                            maxHeight: '90vh', overflowY: 'auto'
                        }}
                    >
                        <InvestForm
                            deal={investDeal}
                            isModal={true}
                            onClose={() => setInvestDeal(null)}
                            onSuccess={() => { setInvestDeal(null); fetchDeals() }}
                        />
                    </div>
                </div>
            )}

            {/* Edit Deal Modal */}
            {editDeal && (
                <div className="modal-backdrop" onClick={() => setEditDeal(null)} style={{ zIndex: 2000 }}>
                    <div
                        className="modal-content glass-card"
                        onClick={e => e.stopPropagation()}
                        style={{
                            maxWidth: '500px', width: '90%', padding: '25px',
                            border: '1px solid rgba(255,255,255,0.1)',
                            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)'
                        }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ margin: 0 }}>✏️ Editar Deal #{editDeal.id}</h3>
                            <button onClick={() => setEditDeal(null)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
                        </div>

                        {error && <p style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: '10px' }}>❌ {error}</p>}

                        <div className="input-group">
                            <label>Equipo</label>
                            <select
                                className="input-field"
                                value={editForm.equipment_id}
                                onChange={e => setEditForm({ ...editForm, equipment_id: e.target.value })}
                            >
                                {equipment.map(eq => (
                                    <option key={eq.id} value={eq.id}>
                                        {eq.name} — ${eq.target_price.toLocaleString()} USD ({eq.vendor})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="input-group">
                            <label>Título del Deal *</label>
                            <input
                                className="input-field"
                                value={editForm.title}
                                onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                            />
                        </div>

                        <div className="input-group">
                            <label>Descripción</label>
                            <textarea
                                className="input-field"
                                value={editForm.description}
                                onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                                rows={3}
                            />
                        </div>

                        <div className="input-group">
                            <label>Instrucciones de Pago</label>
                            <textarea
                                className="input-field"
                                value={editForm.payment_instructions}
                                onChange={e => setEditForm({ ...editForm, payment_instructions: e.target.value })}
                                rows={3}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setEditDeal(null)}>Cancelar</button>
                            <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSaveEdit} disabled={!editForm.title}>Guardar Cambios</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Sell Deal Modal */}
            {sellDeal && (
                <div className="modal-backdrop" onClick={() => { setSellDeal(null); setSellResult(null) }} style={{ zIndex: 2000 }}>
                    <div
                        className="modal-content glass-card"
                        onClick={e => e.stopPropagation()}
                        style={{
                            maxWidth: '520px', width: '90%', padding: '25px',
                            border: '1px solid rgba(255,255,255,0.1)',
                            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
                            maxHeight: '90vh', overflowY: 'auto'
                        }}
                    >
                        {!sellResult ? (
                            <>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                    <h3 style={{ margin: 0 }}>💲 Vender Equipo</h3>
                                    <button onClick={() => setSellDeal(null)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
                                </div>

                                <div style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '12px', padding: '15px', marginBottom: '20px' }}>
                                    <div style={{ fontWeight: 600, marginBottom: '8px' }}>📦 {sellDeal.equipment_name}</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.85rem' }}>
                                        <div>
                                            <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Total Invertido</span>
                                            <div style={{ fontWeight: 700 }}>${sellDeal.funded_amount?.toLocaleString()}</div>
                                        </div>
                                        <div>
                                            <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Ganancia Inv. (5%)</span>
                                            <div style={{ fontWeight: 700, color: '#4ade80' }}>${(sellDeal.funded_amount * 0.05).toFixed(2)}</div>
                                        </div>
                                        <div>
                                            <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Inversores</span>
                                            <div style={{ fontWeight: 700 }}>{sellDeal.investor_count}</div>
                                        </div>
                                        <div>
                                            <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Precio Mínimo</span>
                                            <div style={{ fontWeight: 700, color: '#f59e0b' }}>${(sellDeal.funded_amount * 1.05).toFixed(2)}</div>
                                        </div>
                                    </div>
                                </div>

                                {error && <p style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: '10px' }}>❌ {error}</p>}

                                <div className="input-group">
                                    <label>Precio de Venta (USD) *</label>
                                    <input
                                        className="input-field"
                                        type="number"
                                        min={sellDeal.funded_amount * 1.05}
                                        step="0.01"
                                        value={salePrice}
                                        onChange={e => setSalePrice(e.target.value)}
                                        placeholder={`Mínimo: $${(sellDeal.funded_amount * 1.05).toFixed(2)}`}
                                    />
                                    {salePrice && parseFloat(salePrice) >= sellDeal.funded_amount * 1.05 && (
                                        <div style={{ marginTop: '10px', padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                                                <span>Ganancia Inversores (5%):</span>
                                                <span style={{ color: '#4ade80' }}>${(sellDeal.funded_amount * 0.05).toFixed(2)}</span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700 }}>
                                                <span>Comisión Owner (Excedente):</span>
                                                <span style={{ color: '#f59e0b' }}>${(parseFloat(salePrice) - (sellDeal.funded_amount * 1.05)).toFixed(2)}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                                    <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setSellDeal(null)}>Cancelar</button>
                                    <button
                                        className="btn btn-primary"
                                        style={{ flex: 1, background: 'linear-gradient(135deg, #22c55e, #16a34a)' }}
                                        onClick={handleSell}
                                        disabled={!salePrice || parseFloat(salePrice) < sellDeal.funded_amount * 1.05}
                                    >
                                        Confirmar Venta
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                                    <div style={{ fontSize: '4rem', marginBottom: '10px' }}>🎉</div>
                                    <h3 style={{ color: '#4ade80', margin: '0 0 5px 0' }}>¡Venta Completada!</h3>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{sellResult.message}</p>
                                </div>

                                <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '12px', padding: '15px', marginBottom: '15px' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.85rem' }}>
                                        <div>
                                            <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Precio Venta</span>
                                            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>${sellResult.summary?.sale_price?.toLocaleString()}</div>
                                        </div>
                                        <div>
                                            <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Comisión Owner</span>
                                            <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#f59e0b' }}>${sellResult.summary?.owner_commission?.toFixed(2)}</div>
                                        </div>
                                    </div>
                                </div>

                                <div style={{ marginBottom: '15px' }}>
                                    <h4 style={{ fontSize: '0.85rem', marginBottom: '10px' }}>📊 Distribución (5% Fijo)</h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
                                        {sellResult.investors?.map(inv => (
                                            <div key={inv.id} style={{
                                                background: 'rgba(255,255,255,0.03)',
                                                border: '1px solid rgba(255,255,255,0.05)',
                                                borderRadius: '8px',
                                                padding: '10px',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center'
                                            }}>
                                                <div>
                                                    <strong style={{ fontSize: '0.85rem' }}>{inv.full_name}</strong>
                                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                                        Invirtió: ${inv.amount?.toLocaleString()}
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <div style={{ color: '#4ade80', fontWeight: 700 }}>+${inv.profit?.toFixed(2)}</div>
                                                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                                                        Total: ${(inv.amount + inv.profit).toFixed(2)}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    className="btn btn-primary btn-block"
                                    onClick={() => { setSellDeal(null); setSellResult(null) }}
                                >
                                    Cerrar
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

const thStyle = { textAlign: 'left', padding: '10px', fontSize: '0.8rem', color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.1)' }
const tdStyle = { padding: '10px', fontSize: '0.85rem' }
