const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const db = require('../db');

// Create Checkout Session
router.post('/create-checkout-session', async (req, res) => {
    try {
        const { orderId } = req.body;
        const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);

        if (!order) return res.status(404).json({ error: 'Pedido no encontrado' });

        const origin = req.get('origin');

        // MOCK PAYMENT FOR TESTING (If key is placeholder)
        if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.includes('PLACEHOLDER')) {
            console.log('⚠️ Using MOCK payment since key is placeholder');
            return res.json({
                url: `${origin}/dashboard?success=true&order=${orderId}`
            });
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: order.product,
                        },
                        unit_amount: Math.round(order.unit_price * 100),
                    },
                    quantity: order.quantity || 1,
                },
            ],
            mode: 'payment',
            success_url: `${origin}/dashboard?success=true&order=${orderId}`,
            cancel_url: `${origin}/dashboard?canceled=true`,
            metadata: { orderId: order.id.toString() },
        });

        res.json({ url: session.url });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
