const express = require('express');
const router = express.Router();
const db = require('../db');
const { sendInvoice } = require('../utils/emailService');

// GET all orders
router.get('/', (req, res) => {
    try {
        const { status, search, email, limit = 50, offset = 0 } = req.query;
        let query = 'SELECT * FROM orders WHERE 1=1';
        const params = [];

        if (status) {
            query += ' AND status = ?';
            params.push(status);
        }
        if (email) {
            query += ' AND email = ?';
            params.push(email);
        }
        if (search) {
            query += ' AND (customer_name LIKE ? OR email LIKE ? OR product LIKE ?)';
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(Number(limit), Number(offset));

        const orders = db.prepare(query).all(...params);
        const total = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;

        res.json({ orders, total });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET single order
router.get('/:id', (req, res) => {
    try {
        const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
        if (!order) return res.status(404).json({ error: 'Pedido no encontrado' });
        res.json(order);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST create order
router.post('/', (req, res) => {
    try {
        const { customer_name, email, phone, product, quantity, unit_price, notes, source } = req.body;
        if (!customer_name || !product) {
            return res.status(400).json({ error: 'Nombre y producto son obligatorios' });
        }

        const total_price = (quantity || 1) * (unit_price || 0);

        const stmt = db.prepare(`
      INSERT INTO orders (customer_name, email, phone, product, quantity, unit_price, total_price, notes, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

        const result = stmt.run(
            customer_name, email || null, phone || null, product,
            quantity || 1, unit_price || 0, total_price, notes || null, source || 'web'
        );

        // Also create an income sale record
        if (total_price > 0) {
            db.prepare(`
        INSERT INTO sales (order_id, type, amount, description, category)
        VALUES (?, 'ingreso', ?, ?, 'venta')
      `).run(result.lastInsertRowid, total_price, `Venta: ${product}`);
        }

        const newOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(result.lastInsertRowid);

        // Trigger invoice if paid
        if (newOrder.status === 'pagado') {
            sendInvoice(newOrder).catch(err => console.error('Delayed Invoice Error:', err));
        }

        res.status(201).json(newOrder);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT update order
router.put('/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Pedido no encontrado' });

        const { customer_name, email, phone, product, quantity, unit_price, notes, status } = req.body;
        const total_price = (quantity || existing.quantity) * (unit_price || existing.unit_price);

        db.prepare(`
      UPDATE orders SET
        customer_name = ?, email = ?, phone = ?, product = ?,
        quantity = ?, unit_price = ?, total_price = ?, notes = ?, status = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
            customer_name || existing.customer_name,
            email || existing.email,
            phone || existing.phone,
            product || existing.product,
            quantity || existing.quantity,
            unit_price || existing.unit_price,
            total_price,
            notes !== undefined ? notes : existing.notes,
            status || existing.status,
            req.params.id
        );

        const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);

        // Trigger invoice if status changed TO pagado and it wasn't before
        if (updated.status === 'pagado' && existing.status !== 'pagado') {
            sendInvoice(updated).catch(err => console.error('Delayed Invoice Error:', err));
        }

        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE order
router.delete('/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Pedido no encontrado' });

        db.prepare('DELETE FROM sales WHERE order_id = ?').run(req.params.id);
        db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
        res.json({ message: 'Pedido eliminado' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
