const express = require('express');
const router = express.Router();
const db = require('../db');

// ─── GET ALL CLIENTS ────────────────────────

router.get('/', (req, res) => {
    try {
        const { search, active, limit = 50, offset = 0 } = req.query;
        let query = 'SELECT * FROM clients WHERE 1=1';
        const params = [];

        if (search) {
            query += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ? OR company LIKE ?)';
            params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
        }
        if (active !== undefined) {
            query += ' AND active = ?';
            params.push(Number(active));
        }

        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(Number(limit), Number(offset));

        const clients = db.prepare(query).all(...params);
        const total = db.prepare('SELECT COUNT(*) as count FROM clients').get().count;
        res.json({ clients, total });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET SINGLE CLIENT ─────────────────────

router.get('/:id', (req, res) => {
    try {
        const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
        if (!client) return res.status(404).json({ error: 'Cliente no encontrado' });

        // Also get client's orders
        const orders = db.prepare('SELECT * FROM orders WHERE client_id = ? ORDER BY created_at DESC').all(req.params.id);
        res.json({ ...client, orders });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── CREATE CLIENT ──────────────────────────

router.post('/', (req, res) => {
    try {
        const { name, email, phone, company, address, notes } = req.body;
        if (!name) return res.status(400).json({ error: 'Nombre es obligatorio' });

        const result = db.prepare(`
      INSERT INTO clients (name, email, phone, company, address, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, email || null, phone || null, company || null, address || null, notes || null);

        const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(client);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── UPDATE CLIENT ──────────────────────────

router.put('/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Cliente no encontrado' });

        const { name, email, phone, company, address, notes, active } = req.body;
        db.prepare(`
      UPDATE clients SET name = ?, email = ?, phone = ?, company = ?, address = ?, notes = ?, active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
            name || existing.name,
            email !== undefined ? email : existing.email,
            phone !== undefined ? phone : existing.phone,
            company !== undefined ? company : existing.company,
            address !== undefined ? address : existing.address,
            notes !== undefined ? notes : existing.notes,
            active !== undefined ? active : existing.active,
            req.params.id
        );

        const updated = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── DELETE CLIENT ──────────────────────────

router.delete('/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Cliente no encontrado' });

        // Unlink orders (don't delete them)
        db.prepare('UPDATE orders SET client_id = NULL WHERE client_id = ?').run(req.params.id);
        db.prepare('DELETE FROM clients WHERE id = ?').run(req.params.id);
        res.json({ message: 'Cliente eliminado' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── CLIENT STATS ───────────────────────────

router.get('/:id/stats', (req, res) => {
    try {
        const stats = db.prepare(`
      SELECT
        COUNT(*) as total_orders,
        COALESCE(SUM(total_price), 0) as total_spent,
        MAX(created_at) as last_order
      FROM orders WHERE client_id = ?
    `).get(req.params.id);
        res.json(stats);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
