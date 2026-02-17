const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all deals (public — shows open deals with equipment info)
router.get('/', (req, res) => {
    try {
        const { status } = req.query;
        let query = `
            SELECT d.*, e.name as equipment_name, e.description as equipment_desc,
                   e.vendor, e.category, e.image_url,
                   u.full_name as owner_name, u.username as owner_username
            FROM deals d
            JOIN equipment e ON d.equipment_id = e.id
            JOIN users u ON d.owner_id = u.id
        `;
        if (status) {
            query += ` WHERE d.status = '${status}'`;
        }
        query += ' ORDER BY d.created_at DESC';

        const deals = db.prepare(query).all();

        // Attach investor count and list for each deal
        const dealsWithInvestors = deals.map(deal => {
            const investors = db.prepare(`
                SELECT i.*, u.full_name, u.username
                FROM investments i
                JOIN users u ON i.user_id = u.id
                WHERE i.deal_id = ?
                ORDER BY i.created_at DESC
            `).all(deal.id);

            return {
                ...deal,
                investors,
                investor_count: investors.length,
                percent_funded: deal.target_amount > 0
                    ? (deal.funded_amount >= deal.target_amount ? 100 : Math.floor((deal.funded_amount / deal.target_amount) * 100))
                    : 0
            };
        });

        res.json({ deals: dealsWithInvestors });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET admin unpaid commissions
router.get('/admin/commissions', (req, res) => {
    try {
        const commissions = db.prepare(`
            SELECT id, title, admin_commission, closed_at 
            FROM deals 
            WHERE (status = 'sold' OR status = 'completed') 
              AND admin_commission > 0 
              AND admin_commission_paid = 0
            ORDER BY closed_at DESC
        `).all();

        const total = commissions.reduce((sum, c) => sum + c.admin_commission, 0);
        res.json({ commissions, total });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST mark commissions as paid
router.post('/admin/commissions/payout', (req, res) => {
    try {
        const info = db.prepare(`
            UPDATE deals 
            SET admin_commission_paid = 1 
            WHERE (status = 'sold' OR status = 'completed') 
              AND admin_commission > 0 
              AND admin_commission_paid = 0
        `).run();

        res.json({ message: `¡Comisiones retiradas! ${info.changes} deals procesados.` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET single deal with full details
router.get('/:id', (req, res) => {
    try {
        const deal = db.prepare(`
            SELECT d.*, e.name as equipment_name, e.description as equipment_desc,
                   e.vendor, e.category, e.image_url, e.target_price as equipment_price,
                   u.full_name as owner_name, u.username as owner_username
            FROM deals d
            JOIN equipment e ON d.equipment_id = e.id
            JOIN users u ON d.owner_id = u.id
            WHERE d.id = ?
        `).get(req.params.id);

        if (!deal) return res.status(404).json({ error: 'Deal no encontrado' });

        const investors = db.prepare(`
            SELECT i.*, u.full_name, u.username, u.email
            FROM investments i
            JOIN users u ON i.user_id = u.id
            WHERE i.deal_id = ?
            ORDER BY i.created_at DESC
        `).all(deal.id);

        res.json({
            ...deal,
            investors,
            investor_count: investors.length,
            percent_funded: deal.target_amount > 0
                ? Math.min(100, Math.round((deal.funded_amount / deal.target_amount) * 100))
                : 0
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST create deal (owner must wait 3 months between deals)
router.post('/', (req, res) => {
    try {
        const { owner_id, equipment_id, title, description } = req.body;

        if (!owner_id || !equipment_id || !title) {
            return res.status(400).json({ error: 'Owner, equipo y título son obligatorios' });
        }

        // Check 3-month cooldown — only after a COMPLETED deal
        // First check if user has reset flag
        const user = db.prepare('SELECT cooldown_reset FROM users WHERE id = ?').get(owner_id);
        const skipCooldown = user && user.cooldown_reset === 1;

        if (!skipCooldown) {
            const lastDeal = db.prepare(`
                SELECT closed_at FROM deals
                WHERE owner_id = ? AND status = 'completed'
                ORDER BY closed_at DESC
                LIMIT 1
            `).get(owner_id);

            if (lastDeal && lastDeal.closed_at) {
                const lastClosed = new Date(lastDeal.closed_at);
                const threeMonthsAgo = new Date();
                threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

                if (lastClosed > threeMonthsAgo) {
                    return res.status(403).json({ error: 'Debes esperar 3 meses desde tu último cierre exitoso para publicar otro deal.' });
                }
            }
        } else {
            // Reset the flag
            db.prepare('UPDATE users SET cooldown_reset = 0 WHERE id = ?').run(owner_id);
        }

        // Get equipment price as target amount
        const equipment = db.prepare('SELECT * FROM equipment WHERE id = ?').get(equipment_id);
        if (!equipment) return res.status(404).json({ error: 'Equipo no encontrado' });

        const target_amount = equipment.target_price;

        const result = db.prepare(`
            INSERT INTO deals (owner_id, equipment_id, title, description, target_amount, payment_instructions)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(owner_id, equipment_id, title, description || null, target_amount, req.body.payment_instructions || null);

        const newDeal = db.prepare('SELECT * FROM deals WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(newDeal);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH update deal status (admin)
router.patch('/:id/status', (req, res) => {
    try {
        const { status } = req.body;
        const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
        if (!deal) return res.status(404).json({ error: 'Deal no encontrado' });

        db.prepare(`
            UPDATE deals SET status = ?, closed_at = CASE WHEN ? IN ('completed','cancelled') THEN CURRENT_TIMESTAMP ELSE closed_at END
            WHERE id = ?
        `).run(status, status, req.params.id);

        const updated = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT edit deal (only if no investments yet)
router.put('/:id', (req, res) => {
    try {
        const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
        if (!deal) return res.status(404).json({ error: 'Deal no encontrado' });

        const investmentCount = db.prepare('SELECT COUNT(*) as count FROM investments WHERE deal_id = ?').get(req.params.id).count;
        if (investmentCount > 0) {
            return res.status(400).json({ error: 'No se puede editar un deal con inversiones activas' });
        }

        const { equipment_id, title, description } = req.body;

        // If equipment changed, update target_amount
        let target_amount = deal.target_amount;
        if (equipment_id && equipment_id !== deal.equipment_id) {
            const equipment = db.prepare('SELECT * FROM equipment WHERE id = ?').get(equipment_id);
            if (!equipment) return res.status(404).json({ error: 'Equipo no encontrado' });
            target_amount = equipment.target_price;
        }

        db.prepare(`
            UPDATE deals SET
                equipment_id = COALESCE(?, equipment_id),
                title = COALESCE(?, title),
                description = COALESCE(?, description),
                target_amount = ?,
                payment_instructions = COALESCE(?, payment_instructions)
            WHERE id = ?
        `).run(
            equipment_id || null,
            title || null,
            description !== undefined ? description : null,
            target_amount,
            req.body.payment_instructions || null,
            req.params.id
        );

        const updated = db.prepare(`
            SELECT d.*, e.name as equipment_name, e.vendor, e.category
            FROM deals d JOIN equipment e ON d.equipment_id = e.id
            WHERE d.id = ?
        `).get(req.params.id);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH mark deal as purchased (owner confirms the equipment was bought)
router.patch('/:id/purchase', (req, res) => {
    try {
        const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
        if (!deal) return res.status(404).json({ error: 'Deal no encontrado' });

        if (deal.status !== 'funded') {
            return res.status(400).json({ error: 'El deal debe estar completamente financiado para comprar' });
        }

        db.prepare("UPDATE deals SET status = 'purchased' WHERE id = ?").run(req.params.id);

        const updated = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
        res.json({ message: '¡Compra realizada exitosamente!', deal: updated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH sell the equipment and distribute profits
router.patch('/:id/sell', (req, res) => {
    try {
        const { sale_price } = req.body;
        const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
        if (!deal) return res.status(404).json({ error: 'Deal no encontrado' });

        if (deal.status !== 'purchased') {
            return res.status(400).json({ error: 'El equipo debe estar comprado para poder venderlo' });
        }

        if (!sale_price || isNaN(sale_price)) {
            return res.status(400).json({ error: 'Debes indicar el precio de venta' });
        }

        // Get all investors and calculate total group profit (5% of total invested)
        const investors = db.prepare('SELECT * FROM investments WHERE deal_id = ?').all(req.params.id);
        const totalInvested = investors.reduce((sum, inv) => sum + inv.amount, 0);
        const requiredInvestorProfit = totalInvested * 0.05; // Fixed 5% for investors
        const minSalePrice = totalInvested + requiredInvestorProfit;

        if (parseFloat(sale_price) < minSalePrice) {
            return res.status(400).json({
                error: `El precio mínimo de venta es $${minSalePrice.toFixed(2)} USD (inversión + 5% ganancia)`
            });
        }

        // Calculate Owner's Commission (Surplus)
        const totalProfitGenerated = parseFloat(sale_price) - totalInvested;
        const ownerCommission = totalProfitGenerated - requiredInvestorProfit;

        // Admin commission: 2.5% of total profit
        const adminCommission = totalProfitGenerated * 0.025;

        // Distribute 5% fixed profit to each investor
        const updateProfit = db.prepare('UPDATE investments SET profit = ?, payment_status = ? WHERE id = ?');
        const distributeAll = db.transaction(() => {
            investors.forEach(inv => {
                const fixedProfit = inv.amount * 0.05;
                updateProfit.run(fixedProfit, 'verified', inv.id);
            });

            // Update deal: set sale_price, admin_commission, status to 'sold', closed_at
            db.prepare(`
                UPDATE deals SET sale_price = ?, admin_commission = ?, status = 'sold', closed_at = CURRENT_TIMESTAMP WHERE id = ?
            `).run(parseFloat(sale_price), adminCommission, req.params.id);
        });

        distributeAll();

        // Fetch updated deal with investors
        const updatedDeal = db.prepare(`
            SELECT d.*, e.name as equipment_name, e.vendor, e.category,
                   u.full_name as owner_name
            FROM deals d
            JOIN equipment e ON d.equipment_id = e.id
            JOIN users u ON d.owner_id = u.id
            WHERE d.id = ?
        `).get(req.params.id);

        const updatedInvestors = db.prepare(`
            SELECT i.*, u.full_name, u.username 
            FROM investments i JOIN users u ON i.user_id = u.id 
            WHERE i.deal_id = ?
        `).all(req.params.id);

        res.json({
            message: `¡Venta completada! Inversores recibieron 5%. Owner recibió el excedente.`,
            deal: updatedDeal,
            investors: updatedInvestors,
            summary: {
                sale_price: parseFloat(sale_price),
                total_invested: totalInvested,
                total_investor_profit: requiredInvestorProfit,
                owner_commission: ownerCommission,
                admin_commission: adminCommission,
                investors_count: investors.length
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST distribute profits (admin triggers payout readiness)
router.post('/:id/distribute', (req, res) => {
    try {
        const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
        if (!deal) return res.status(404).json({ error: 'Deal no encontrado' });

        if (deal.status !== 'sold') {
            return res.status(400).json({ error: 'El deal debe estar vendido para distribuir ganancias' });
        }

        // Transaction: update deal status and set all investments payout_status to 'ready'
        const distributeTransaction = db.transaction(() => {
            // Update deal to completed
            db.prepare("UPDATE deals SET status = 'completed' WHERE id = ?").run(req.params.id);

            // Update all investments payout_status
            db.prepare("UPDATE investments SET payout_status = 'ready' WHERE deal_id = ?").run(req.params.id);

            // Release Frozen Funds: Check if this Owner has other deals pending.
            // If ALL their deals are now completed (or cancelled), release their locked_balance.
            const ownerId = deal.owner_id;
            const activeDeals = db.prepare(`
                SELECT COUNT(*) as count FROM deals 
                WHERE owner_id = ? AND status IN ('funded', 'purchased', 'sold') AND id != ?
            `).get(ownerId, req.params.id);

            if (activeDeals.count === 0) {
                // Release funds!
                const user = db.prepare('SELECT locked_balance FROM users WHERE id = ?').get(ownerId);
                if (user && user.locked_balance > 0) {
                    db.prepare('UPDATE users SET wallet_balance = wallet_balance + ?, locked_balance = 0 WHERE id = ?')
                        .run(user.locked_balance, ownerId);
                }
            }
        });

        distributeTransaction();

        res.json({ message: '¡Ganancias distribuidas! Los inversores pueden recibir sus fondos.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE deal (admin only, only if no investments)
router.delete('/:id', (req, res) => {
    try {
        const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
        if (!deal) return res.status(404).json({ error: 'Deal no encontrado' });

        const investmentCount = db.prepare('SELECT COUNT(*) as count FROM investments WHERE deal_id = ?').get(req.params.id).count;
        if (investmentCount > 0) {
            return res.status(400).json({ error: 'No se puede eliminar un deal con inversiones activas' });
        }

        db.prepare('DELETE FROM deals WHERE id = ?').run(req.params.id);
        res.json({ message: 'Deal eliminado' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
