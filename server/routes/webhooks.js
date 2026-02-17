const express = require('express');
const router = express.Router();
const db = require('../db');

// N8N Webhook: New order from WhatsApp/Email
router.post('/new-order', (req, res) => {
    try {
        const { customer_name, email, phone, product, quantity, unit_price, notes, source } = req.body;

        if (!customer_name || !product) {
            return res.status(400).json({ error: 'customer_name and product are required' });
        }

        const total_price = (quantity || 1) * (unit_price || 0);

        const result = db.prepare(`
      INSERT INTO orders (customer_name, email, phone, product, quantity, unit_price, total_price, notes, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
            customer_name, email || null, phone || null, product,
            quantity || 1, unit_price || 0, total_price,
            notes || null, source || 'n8n'
        );

        if (total_price > 0) {
            db.prepare(`
        INSERT INTO sales (order_id, type, amount, description, category)
        VALUES (?, 'ingreso', ?, ?, 'venta')
      `).run(result.lastInsertRowid, total_price, `Venta: ${product}`);
        }

        const newOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(result.lastInsertRowid);

        res.status(201).json({
            success: true,
            message: `Pedido #${newOrder.id} creado exitosamente`,
            order: newOrder
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// N8N Webhook: Update order status
router.post('/status-change', (req, res) => {
    try {
        const { order_id, status } = req.body;

        if (!order_id || !status) {
            return res.status(400).json({ error: 'order_id and status are required' });
        }

        const validStatuses = ['pendiente', 'confirmado', 'en_proceso', 'enviado', 'entregado', 'cancelado'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
        }

        const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(order_id);
        if (!existing) return res.status(404).json({ error: 'Order not found' });

        db.prepare(`
      UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(status, order_id);

        const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order_id);

        res.json({
            success: true,
            message: `Pedido #${order_id} actualizado a "${status}"`,
            order: updated
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// N8N Webhook: Get order details (for calendar/email templates)
router.post('/order-details', (req, res) => {
    try {
        const { order_id } = req.body;
        if (!order_id) return res.status(400).json({ error: 'order_id is required' });

        const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(order_id);
        if (!order) return res.status(404).json({ error: 'Order not found' });

        res.json({
            success: true,
            order,
            calendar_summary: `Pedido #${order.id}: ${order.product} x${order.quantity} - ${order.customer_name}`,
            calendar_description: `Cliente: ${order.customer_name}\nEmail: ${order.email || 'N/A'}\nTeléfono: ${order.phone || 'N/A'}\nProducto: ${order.product}\nCantidad: ${order.quantity}\nTotal: $${order.total_price}\nNotas: ${order.notes || 'Sin notas'}`
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
