const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');

// POST /api/contact
router.post('/', async (req, res) => {
    try {
        const { name, email, subject, message } = req.body;

        if (!name || !email || !message) {
            return res.status(400).json({ error: 'Todos los campos son obligatorios' });
        }

        // Save to Database
        try {
            const db = require('../db');
            db.prepare(`
                INSERT INTO messages (name, email, subject, message)
                VALUES (?, ?, ?, ?)
            `).run(name, email, subject || 'Sin Asunto', message);
        } catch (dbError) {
            console.error('Error saving message to DB:', dbError);
            // We continue even if DB fails, to attempt email sending
        }

        // Configure Nodemailer
        // If EMAIL_USER and EMAIL_PASS are not set, we'll log to console (Mock mode)
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.log('⚠️ Email Credentials not found in .env. Logging email instead:');
            console.log(`From: ${name} <${email}>\nSubject: ${subject}\nMessage: ${message}`);
            return res.json({ message: 'Mensaje guardado y recibido (Simulación: Faltan credenciales SMTP)' });
        }

        const transporter = nodemailer.createTransport({
            service: 'gmail', // Or customizable via env
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        const mailOptions = {
            from: `"${name}" <${email}>`,
            to: process.env.EMAIL_USER,
            replyTo: email,
            subject: `Contacto Web: ${subject || 'Nuevo Mensaje'}`,
            text: `Nombre: ${name}\nEmail: ${email}\n\nMensaje:\n${message}`,
            html: `
                <h3>Nuevo mensaje de contacto</h3>
                <p><strong>Nombre:</strong> ${name}</p>
                <p><strong>Email:</strong> ${email}</p>
                <p><strong>Mensaje:</strong></p>
                <pre>${message}</pre>
            `
        };

        await transporter.sendMail(mailOptions);
        res.json({ message: 'Correo enviado y guardado correctamente' });

    } catch (error) {
        console.error('Error sending email:', error);
        res.status(500).json({ error: 'Error al enviar el correo' });
    }
});

// GET all messages (for admin)
router.get('/', (req, res) => {
    try {
        const db = require('../db');
        const messages = db.prepare('SELECT * FROM messages ORDER BY created_at DESC').all();
        res.json({ messages });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT mark as read
router.put('/:id/read', (req, res) => {
    try {
        const db = require('../db');
        db.prepare('UPDATE messages SET read = 1 WHERE id = ?').run(req.params.id);
        res.json({ message: 'Marcado como leído' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE message
router.delete('/:id', (req, res) => {
    try {
        const db = require('../db');
        db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.id);
        res.json({ message: 'Mensaje eliminado' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
