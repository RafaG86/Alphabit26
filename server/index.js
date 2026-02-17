require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/users', require('./routes/users'));
app.use('/api/clients', require('./routes/clients'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/sales', require('./routes/sales'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/coop', require('./routes/coop'));
/* ─── Investment Platform ─── */
app.use('/api/equipment', require('./routes/equipment'));
app.use('/api/deals', require('./routes/deals'));
app.use('/api/investments', require('./routes/investments'));
app.use('/api/upload', require('./routes/upload'));
/* ─── Payments ─── */
app.use('/api/payments', require('./routes/payments'));
app.use('/api/wompi', require('./routes/wompi'));
app.use('/api/trm', require('./routes/trm'));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API info endpoint
app.get('/api', (req, res) => {
    res.json({
        name: 'AlphaBit API', version: '2.0',
        endpoints: ['/api/health', '/api/equipment', '/api/deals', '/api/investments', '/api/users', '/api/upload']
    });
});

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve frontend (built React app)
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));

// Fallback: serve index.html for any non-API route (React Router support)
app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 AlphaBit Server running on http://localhost:${PORT}`);
    console.log(`📊 Dashboard API: http://localhost:${PORT}/api`);
    console.log(`🌐 Landing Page: http://localhost:${PORT}`);
});
