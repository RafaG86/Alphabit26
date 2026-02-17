const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all sales
router.get('/', (req, res) => {
    try {
        const { type, limit = 50, offset = 0 } = req.query;
        let query = 'SELECT * FROM sales WHERE 1=1';
        const params = [];

        if (type) {
            query += ' AND type = ?';
            params.push(type);
        }

        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(Number(limit), Number(offset));

        const sales = db.prepare(query).all(...params);
        res.json({ sales });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET financial summary
router.get('/summary', (req, res) => {
    try {
        const { from, to } = req.query;
        let dateFilter = '';
        const params = [];

        if (from && to) {
            dateFilter = ' AND created_at BETWEEN ? AND ?';
            params.push(from, to);
        }

        const income = db.prepare(
            `SELECT COALESCE(SUM(amount), 0) as total FROM sales WHERE type = 'ingreso'${dateFilter}`
        ).get(...params).total;

        const costs = db.prepare(
            `SELECT COALESCE(SUM(amount), 0) as total FROM sales WHERE type = 'costo'${dateFilter}`
        ).get(...params).total;

        const profit = income - costs;
        const margin = income > 0 ? ((profit / income) * 100).toFixed(2) : 0;

        // Monthly breakdown
        const monthly = db.prepare(`
      SELECT
        strftime('%Y-%m', created_at) as month,
        SUM(CASE WHEN type = 'ingreso' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'costo' THEN amount ELSE 0 END) as costs
      FROM sales
      WHERE 1=1${dateFilter}
      GROUP BY strftime('%Y-%m', created_at)
      ORDER BY month DESC
      LIMIT 12
    `).all(...params);

        // Orders count by status
        const orderStats = db.prepare(`
      SELECT status, COUNT(*) as count FROM orders GROUP BY status
    `).all();

        res.json({
            income,
            costs,
            profit,
            margin: Number(margin),
            monthly: monthly.reverse(),
            orderStats
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST create sale record
router.post('/', (req, res) => {
    try {
        const { order_id, type, amount, description, category } = req.body;
        if (!type || !amount) {
            return res.status(400).json({ error: 'Tipo y monto son obligatorios' });
        }
        if (!['ingreso', 'costo'].includes(type)) {
            return res.status(400).json({ error: "Tipo debe ser 'ingreso' o 'costo'" });
        }

        const result = db.prepare(`
      INSERT INTO sales (order_id, type, amount, description, category)
      VALUES (?, ?, ?, ?, ?)
    `).run(order_id || null, type, amount, description || null, category || null);

        const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(sale);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE sale
router.delete('/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Registro no encontrado' });

        db.prepare('DELETE FROM coop_sales WHERE sale_id = ?').run(req.params.id);
        db.prepare('DELETE FROM sales WHERE id = ?').run(req.params.id);
        res.json({ message: 'Registro eliminado' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH confirm sale
router.patch('/:id/confirm', (req, res) => {
    try {
        const { confirmed } = req.body; // 1 or 0
        const existing = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Registro no encontrado' });

        db.prepare('UPDATE sales SET confirmed = ? WHERE id = ?').run(confirmed ? 1 : 0, req.params.id);

        const updated = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
