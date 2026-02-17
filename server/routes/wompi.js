const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db');

// Generate Payment Signature
router.post('/signature', (req, res) => {
    try {
        const { orderId } = req.body;
        const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);

        if (!order) return res.status(404).json({ error: 'Pedido no encontrado' });

        const reference = `ORDER-${order.id}-${Date.now()}`; // Unique reference
        const amountInCents = Math.round(order.total_price * 100); // Wompi uses cents
        const currency = 'COP';
        const integritySecret = process.env.WOMPI_INTEGRITY_KEY;

        // Signature format: SHA256(reference + amountInCents + currency + integritySecret)
        const rawSignature = `${reference}${amountInCents}${currency}${integritySecret}`;
        const signature = crypto.createHash('sha256').update(rawSignature).digest('hex');

        res.json({
            reference,
            amountInCents,
            currency,
            signature,
            publicKey: process.env.WOMPI_PUBLIC_KEY,
            redirectUrl: req.get('origin') + `/dashboard?wompi_status=true&order=${orderId}` // Wompi redirects here
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
