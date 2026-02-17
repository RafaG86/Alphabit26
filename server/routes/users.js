const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db');

function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

// ─── LOGIN ──────────────────────────────────

router.post('/login', (req, res) => {
    try {
        const { username, password } = req.body;
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const ipAddress = req.ip || req.connection.remoteAddress;

        if (!username || !password) {
            return res.status(400).json({ error: 'Usuario y contraseña son obligatorios' });
        }

        const user = db.prepare('SELECT * FROM users WHERE username = ? AND active = 1').get(username);
        if (!user) return res.status(401).json({ error: 'Usuario no encontrado' });

        const hash = hashPassword(password);
        if (hash !== user.password_hash) {
            return res.status(401).json({ error: 'Contraseña incorrecta' });
        }

        // Generate Session Token
        const token = crypto.randomBytes(32).toString('hex');

        // Session Limit: Max 2 for admins
        if (user.role === 'admin') {
            const activeSessions = db.prepare('SELECT id FROM sessions WHERE user_id = ? ORDER BY last_active ASC').all(user.id);
            if (activeSessions.length >= 2) {
                db.prepare('DELETE FROM sessions WHERE id = ?').run(activeSessions[0].id);
            }
        }

        // Insert New Session
        db.prepare('INSERT INTO sessions (user_id, token, ip_address, user_agent) VALUES (?, ?, ?, ?)').run(user.id, token, ipAddress, userAgent);

        const { password_hash, ...safeUser } = user;
        res.json({ message: 'Login exitoso', user: safeUser, token });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── REGISTER ───────────────────────────────

router.post('/register', (req, res) => {
    try {
        const { username, email, password, full_name, role } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Usuario, email y contraseña son obligatorios' });
        }

        const existing = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
        if (existing) return res.status(409).json({ error: 'Usuario o email ya existe' });

        const hash = hashPassword(password);
        const result = db.prepare(`
      INSERT INTO users (username, email, password_hash, full_name, role)
      VALUES (?, ?, ?, ?, ?)
    `).run(username, email, hash, full_name || username, role || 'user');

        const newUser = db.prepare('SELECT id, username, email, full_name, role, active, created_at FROM users WHERE id = ?').get(result.lastInsertRowid);

        // Generate Session Token for Auto-Login
        const token = crypto.randomBytes(32).toString('hex');
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const ipAddress = req.ip || req.connection.remoteAddress;

        db.prepare('INSERT INTO sessions (user_id, token, ip_address, user_agent) VALUES (?, ?, ?, ?)').run(newUser.id, token, ipAddress, userAgent);

        res.status(201).json({ user: newUser, token });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET ALL USERS ──────────────────────────

router.get('/', (req, res) => {
    try {
        const users = db.prepare(`
            SELECT u.*, 
            (SELECT MAX(closed_at) FROM deals WHERE owner_id = u.id AND status = 'completed') as last_deal_date
            FROM users u 
            ORDER BY u.created_at DESC
        `).all();
        res.json({ users });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET SINGLE USER ────────────────────────

router.get('/:id', (req, res) => {
    try {
        const user = db.prepare('SELECT id, username, email, full_name, role, active, created_at FROM users WHERE id = ?').get(req.params.id);
        if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── UPDATE USER ────────────────────────────

router.put('/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' });

        const { username, email, full_name, role, active, password } = req.body;

        let newHash = existing.password_hash;
        if (password) newHash = hashPassword(password);

        db.prepare(`
      UPDATE users SET username = ?, email = ?, password_hash = ?, full_name = ?, role = ?, active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
            username || existing.username,
            email || existing.email,
            newHash,
            full_name || existing.full_name,
            role || existing.role,
            active !== undefined ? active : existing.active,
            req.params.id
        );

        const updated = db.prepare('SELECT id, username, email, full_name, role, active, created_at, updated_at FROM users WHERE id = ?').get(req.params.id);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── DELETE USER ────────────────────────────

// ─── RESET COOLDOWN ─────────────────────────

router.post('/:id/reset-cooldown', (req, res) => {
    try {
        db.prepare('UPDATE users SET cooldown_reset = 1 WHERE id = ?').run(req.params.id);
        res.json({ message: 'Cooldown reiniciado. El usuario puede crear un deal ahora.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── DELETE USER ────────────────────────────

router.delete('/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' });

        if (existing.role === 'admin') {
            const adminCount = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin' AND active = 1").get().count;
            if (adminCount <= 1) return res.status(400).json({ error: 'No puedes eliminar el último administrador' });
        }

        db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
        res.json({ message: 'Usuario eliminado' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── RESET PASSWORD ─────────────────────────

router.post('/:id/reset-password', async (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' });

        // Generate random 8-char password
        const tempPassword = crypto.randomBytes(4).toString('hex');
        const hash = hashPassword(tempPassword);

        // Update DB
        db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(hash, req.params.id);

        // Configure Email (Reuse logic from contact.js ideally, but inline here for speed)
        // If no env vars, log it
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.log(`⚠️ Password Reset for ${existing.username}: New Password = ${tempPassword}`);
            return res.json({ message: 'Contraseña reiniciada (Simulación: Ver consola)', tempPassword });
        }

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
        });

        await transporter.sendMail({
            from: `"AlphaBit Admin" <${process.env.EMAIL_USER}>`,
            to: existing.email,
            subject: 'Restablecimiento de Contraseña - AlphaBit',
            text: `Hola ${existing.full_name || existing.username},\n\nTu contraseña ha sido restablecida por un administrador.\n\nNueva contraseña: ${tempPassword}\n\nPor favor inicia sesión y cámbiala lo antes posible.\n\nAtentamente,\nEquipo AlphaBit`,
            html: `
                <h3>Restablecimiento de Contraseña</h3>
                <p>Hola <strong>${existing.full_name || existing.username}</strong>,</p>
                <p>Tu contraseña ha sido restablecida por un administrador.</p>
                <p><strong>Nueva contraseña:</strong> <code style="background:#eee;padding:4px;font-size:1.2em">${tempPassword}</code></p>
                <p>Por favor inicia sesión y cámbiala lo antes posible.</p>
                <br>
                <p><em>Equipo AlphaBit</em></p>
            `
        });

        res.json({ message: 'Contraseña enviada al correo del usuario' });

    } catch (err) {
        console.error('Password Reset Error:', err);
        res.status(500).json({ error: 'Error al restablecer contraseña' });
    }
});


// ─── SESSION ROUTES ────────────────────────

// Helper to get user from token
const getUserByToken = (req) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return null;

    // Update last_active
    const session = db.prepare('SELECT * FROM sessions WHERE token = ?').get(token);
    if (!session) return null;

    db.prepare('UPDATE sessions SET last_active = CURRENT_TIMESTAMP WHERE id = ?').run(session.id);
    return { ...session, ...db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id) };
}

router.get('/sessions', (req, res) => {
    try {
        const user = getUserByToken(req);
        if (!user) return res.status(401).json({ error: 'No autorizado' });

        const sessions = db.prepare('SELECT id, ip_address, user_agent, last_active, created_at, (token = ?) as is_current FROM sessions WHERE user_id = ? ORDER BY last_active DESC').all(user.token, user.user_id);

        res.json({ sessions });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.delete('/sessions/:id', (req, res) => {
    try {
        const user = getUserByToken(req);
        if (!user) return res.status(401).json({ error: 'No autorizado' });

        const session = db.prepare('SELECT * FROM sessions WHERE id = ? AND user_id = ?').get(req.params.id, user.user_id);
        if (!session) return res.status(404).json({ error: 'Sesión no encontrada' });

        db.prepare('DELETE FROM sessions WHERE id = ?').run(req.params.id);
        res.json({ message: 'Sesión cerrada' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/logout', (req, res) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        if (token) {
            db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
        }
        res.json({ message: 'Logout exitoso' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET user balance
router.get('/:id/balance', (req, res) => {
    try {
        const user = db.prepare('SELECT wallet_balance, locked_balance FROM users WHERE id = ?').get(req.params.id);
        if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
