const express = require('express');
const router = express.Router();
const db = require('../db');

// ─── MEMBERS ────────────────────────────────────────

// GET all coop members
router.get('/members', (req, res) => {
    try {
        const members = db.prepare('SELECT * FROM coop_members ORDER BY name').all();
        res.json({ members });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST create member
router.post('/members', (req, res) => {
    try {
        const { name, email, phone, role } = req.body;
        if (!name) return res.status(400).json({ error: 'Nombre es obligatorio' });

        const result = db.prepare(`
      INSERT INTO coop_members (name, email, phone, role)
      VALUES (?, ?, ?, ?)
    `).run(name, email || null, phone || null, role || 'vendedor');

        const member = db.prepare('SELECT * FROM coop_members WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(member);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT update member
router.put('/members/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM coop_members WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Miembro no encontrado' });

        const { name, email, phone, role, active } = req.body;
        db.prepare(`
      UPDATE coop_members SET name = ?, email = ?, phone = ?, role = ?, active = ? WHERE id = ?
    `).run(
            name || existing.name, email || existing.email,
            phone || existing.phone, role || existing.role,
            active !== undefined ? active : existing.active, req.params.id
        );

        const updated = db.prepare('SELECT * FROM coop_members WHERE id = ?').get(req.params.id);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE member
router.delete('/members/:id', (req, res) => {
    try {
        db.prepare('DELETE FROM coop_sales WHERE member_id = ?').run(req.params.id);
        db.prepare('DELETE FROM coop_members WHERE id = ?').run(req.params.id);
        res.json({ message: 'Miembro eliminado' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── COOPERATIVE SALES ──────────────────────────────

// GET coop sales with member info
router.get('/sales', (req, res) => {
    try {
        const sales = db.prepare(`
      SELECT cs.*, cm.name as member_name, s.amount as sale_amount, s.description as sale_description
      FROM coop_sales cs
      JOIN coop_members cm ON cs.member_id = cm.id
      JOIN sales s ON cs.sale_id = s.id
      ORDER BY cs.created_at DESC
    `).all();
        res.json({ sales });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST assign sale to coop member
router.post('/sales', (req, res) => {
    try {
        const { sale_id, member_id, commission_pct } = req.body;
        if (!sale_id || !member_id) {
            return res.status(400).json({ error: 'sale_id y member_id son obligatorios' });
        }

        const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(sale_id);
        if (!sale) return res.status(404).json({ error: 'Venta no encontrada' });

        const commission_amount = (sale.amount * (commission_pct || 0)) / 100;

        const result = db.prepare(`
      INSERT INTO coop_sales (sale_id, member_id, commission_pct, commission_amount)
      VALUES (?, ?, ?, ?)
    `).run(sale_id, member_id, commission_pct || 0, commission_amount);

        const coopSale = db.prepare('SELECT * FROM coop_sales WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(coopSale);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET member performance summary
router.get('/performance', (req, res) => {
    try {
        const performance = db.prepare(`
      SELECT
        cm.id, cm.name, cm.role,
        COUNT(cs.id) as total_sales,
        COALESCE(SUM(cs.commission_amount), 0) as total_commissions,
        COALESCE(SUM(s.amount), 0) as total_revenue
      FROM coop_members cm
      LEFT JOIN coop_sales cs ON cm.id = cs.member_id
      LEFT JOIN sales s ON cs.sale_id = s.id
      WHERE cm.active = 1
      GROUP BY cm.id
      ORDER BY total_revenue DESC
    `).all();
        res.json({ performance });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
