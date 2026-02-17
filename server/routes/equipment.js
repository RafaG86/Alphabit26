const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all equipment (public)
router.get('/', (req, res) => {
    try {
        const equipment = db.prepare('SELECT * FROM equipment WHERE active = 1 ORDER BY created_at DESC').all();
        res.json({ equipment });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET single equipment
router.get('/:id', (req, res) => {
    try {
        const item = db.prepare('SELECT * FROM equipment WHERE id = ?').get(req.params.id);
        if (!item) return res.status(404).json({ error: 'Equipo no encontrado' });
        res.json(item);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST create equipment (admin only)
router.post('/', (req, res) => {
    try {
        const { name, description, vendor, image_url, target_price, category, type, location, carrier } = req.body;
        if (!name || !target_price) {
            return res.status(400).json({ error: 'Nombre y precio son obligatorios' });
        }

        const result = db.prepare(`
            INSERT INTO equipment (name, description, vendor, image_url, target_price, category, type, location, carrier)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            name,
            description || null,
            vendor || null,
            image_url || null,
            target_price,
            category || null,
            type || 'product',
            location || null,
            carrier || null
        );

        const newItem = db.prepare('SELECT * FROM equipment WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(newItem);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT update equipment
router.put('/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM equipment WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Equipo no encontrado' });

        const { name, description, vendor, image_url, target_price, category, active, type, location, carrier } = req.body;

        db.prepare(`
            UPDATE equipment SET name = ?, description = ?, vendor = ?, image_url = ?, target_price = ?, category = ?, active = ?, type = ?, location = ?, carrier = ?
            WHERE id = ?
        `).run(
            name || existing.name,
            description !== undefined ? description : existing.description,
            vendor || existing.vendor,
            image_url !== undefined ? image_url : existing.image_url,
            target_price || existing.target_price,
            category || existing.category,
            active !== undefined ? active : existing.active,
            type || existing.type,
            location || existing.location,
            carrier || existing.carrier,
            req.params.id
        );

        const updated = db.prepare('SELECT * FROM equipment WHERE id = ?').get(req.params.id);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
