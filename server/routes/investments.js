const express = require('express');
const router = express.Router();
const db = require('../db');

// POST create investment
router.post('/', (req, res) => {
    try {
        const { deal_id, user_id, amount, payment_proof } = req.body;

        if (!deal_id || !user_id || !amount) {
            return res.status(400).json({ error: 'Deal, usuario y monto son obligatorios' });
        }

        // Check deal exists and is open
        const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(deal_id);
        if (!deal) return res.status(404).json({ error: 'Deal no encontrado' });
        if (deal.status !== 'open') {
            return res.status(400).json({ error: 'Este deal ya no acepta inversiones' });
        }

        // Check if user already has an investment in this deal
        const existingInvestment = db.prepare('SELECT COUNT(*) as count FROM investments WHERE deal_id = ? AND user_id = ?').get(deal_id, user_id);
        const hasInvested = existingInvestment.count > 0;

        // Minimum investment rule: $10 USD (unless user already invested, then any amount is allowed to close gaps)
        if (amount < 10 && !hasInvested) {
            return res.status(400).json({ error: 'La inversión mínima es de $10 USD para nuevos inversores' });
        }

        // Check remaining capacity (with precision fix)
        const remaining = parseFloat((deal.target_amount - deal.funded_amount).toFixed(2));
        if (amount > remaining) {
            return res.status(400).json({
                error: `El monto excede lo disponible. Máximo: $${remaining.toFixed(2)} USD`
            });
        }

        // Calculate profit (5%)
        const profit = amount * 0.05;

        const result = db.prepare(`
            INSERT INTO investments (deal_id, user_id, amount, profit, payment_proof)
            VALUES (?, ?, ?, ?, ?)
        `).run(deal_id, user_id, amount, profit, payment_proof || null);

        // Update funded_amount
        const newFunded = deal.funded_amount + amount;
        db.prepare('UPDATE deals SET funded_amount = ? WHERE id = ?').run(newFunded, deal_id);

        // Auto-close if fully funded
        if (newFunded >= deal.target_amount) {
            db.prepare("UPDATE deals SET status = 'funded', closed_at = CURRENT_TIMESTAMP WHERE id = ?").run(deal_id);
        }

        const newInvestment = db.prepare(`
            SELECT i.*, u.full_name, u.username
            FROM investments i
            JOIN users u ON i.user_id = u.id
            WHERE i.id = ?
        `).get(result.lastInsertRowid);

        res.status(201).json(newInvestment);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET user's investments
router.get('/my/:userId', (req, res) => {
    try {
        const investments = db.prepare(`
            SELECT i.*, d.title as deal_title, d.status as deal_status,
                   d.target_amount, d.funded_amount,
                   e.name as equipment_name, e.vendor
            FROM investments i
            JOIN deals d ON i.deal_id = d.id
            JOIN equipment e ON d.equipment_id = e.id
            WHERE i.user_id = ?
            ORDER BY i.created_at DESC
        `).all(req.params.userId);

        const summary = {
            total_invested: investments.reduce((sum, inv) => sum + inv.amount, 0),
            total_profit: investments.reduce((sum, inv) => sum + inv.profit, 0),
            pending_count: investments.filter(i => i.payment_status === 'pending').length,
            verified_count: investments.filter(i => i.payment_status === 'verified').length
        };

        res.json({ investments, summary });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET all investments (admin)
router.get('/', (req, res) => {
    try {
        const { status } = req.query;
        let query = `
            SELECT i.*, u.full_name, u.username, u.email,
                   d.title as deal_title, d.status as deal_status,
                   e.name as equipment_name
            FROM investments i
            JOIN users u ON i.user_id = u.id
            JOIN deals d ON i.deal_id = d.id
            JOIN equipment e ON d.equipment_id = e.id
        `;
        if (status) query += ` WHERE i.payment_status = '${status}'`;
        query += ' ORDER BY i.created_at DESC';

        const investments = db.prepare(query).all();
        res.json({ investments });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH verify/reject payment proof (Owner or Admin)
router.patch('/:id/verify', (req, res) => {
    try {
        const { payment_status, verified_by } = req.body;

        if (!['verified', 'rejected'].includes(payment_status)) {
            return res.status(400).json({ error: 'Estado debe ser verified o rejected' });
        }

        const investment = db.prepare('SELECT * FROM investments WHERE id = ?').get(req.params.id);
        if (!investment) return res.status(404).json({ error: 'Inversión no encontrada' });

        // Verify if the user verifying is the Owner of the deal (or admin - simplified checks here)
        const deal = db.prepare('SELECT owner_id FROM deals WHERE id = ?').get(investment.deal_id);
        if (deal.owner_id !== verified_by) {
            // In a real app we would check admin role here too, but for now strict on Owner for this flow
            // Allowing admins would require checking the user role for 'verified_by'
            const verifier = db.prepare('SELECT role FROM users WHERE id = ?').get(verified_by);
            if (!verifier || verifier.role !== 'admin') {
                return res.status(403).json({ error: 'Solo el Owner del deal puede verificar este pago' });
            }
        }

        db.prepare(`
            UPDATE investments SET payment_status = ?, verified_by = ? WHERE id = ?
        `).run(payment_status, verified_by || null, req.params.id);

        // If rejected, refund the funded_amount
        if (payment_status === 'rejected') {
            const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(investment.deal_id);
            if (deal) {
                const newFunded = Math.max(0, deal.funded_amount - investment.amount);
                db.prepare('UPDATE deals SET funded_amount = ?, status = ? WHERE id = ?')
                    .run(newFunded, 'open', deal.id);
            }
        }

        const updated = db.prepare(`
            SELECT i.*, u.full_name, u.username
            FROM investments i
            JOIN users u ON i.user_id = u.id
            WHERE i.id = ?
        `).get(req.params.id);

        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH upload payment proof
router.patch('/:id/proof', (req, res) => {
    try {
        const { payment_proof } = req.body;
        const investment = db.prepare('SELECT * FROM investments WHERE id = ?').get(req.params.id);
        if (!investment) return res.status(404).json({ error: 'Inversión no encontrada' });

        db.prepare('UPDATE investments SET payment_proof = ?, payment_status = ? WHERE id = ?')
            .run(payment_proof, 'pending', req.params.id);

        const updated = db.prepare('SELECT * FROM investments WHERE id = ?').get(req.params.id);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST confirm payout received (investor action)
router.post('/:id/payout', (req, res) => {
    try {
        const investment = db.prepare('SELECT * FROM investments WHERE id = ?').get(req.params.id);
        if (!investment) return res.status(404).json({ error: 'Inversión no encontrada' });

        if (investment.payout_status !== 'ready') {
            return res.status(400).json({ error: 'El pago aún no está listo para ser recibido' });
        }

        // Calculate total payout (Principal + Profit)
        const totalPayout = investment.amount + investment.profit;

        // Frozen Funds Logic:
        // Check if the investor (user_id) is an Owner of any ACTIVE deals (funded, purchased, sold)
        // If they have active deals, this money goes to 'locked_balance'.
        // If not, it goes to 'wallet_balance'.
        const activeDeals = db.prepare(`
            SELECT COUNT(*) as count FROM deals 
            WHERE owner_id = ? AND status IN ('funded', 'purchased', 'sold')
        `).get(investment.user_id);

        const isLocked = activeDeals.count > 0;
        const targetColumn = isLocked ? 'locked_balance' : 'wallet_balance';

        const transaction = db.transaction(() => {
            // Update investment status
            db.prepare("UPDATE investments SET payout_status = 'paid' WHERE id = ?").run(req.params.id);

            // Add funds to user
            db.prepare(`UPDATE users SET ${targetColumn} = ${targetColumn} + ? WHERE id = ?`)
                .run(totalPayout, investment.user_id);
        });

        transaction();

        res.json({
            message: isLocked
                ? `¡Fondos recibidos! Se han acreditado $${totalPayout} en tu SALDO CONGELADO porque tienes deals activos.`
                : `¡Ganancia recibida exitosamente! Se han acreditado $${totalPayout} en tu billetera.`
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
