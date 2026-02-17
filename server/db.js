const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'alphabit.db');
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT,
    role TEXT DEFAULT 'user' CHECK(role IN ('admin', 'user', 'vendedor')),
    active INTEGER DEFAULT 1,
    cooldown_reset INTEGER DEFAULT 0,
    wallet_balance REAL DEFAULT 0,
    locked_balance REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migration: add cooldown_reset to users if not exists
try {
  db.prepare("SELECT cooldown_reset FROM users LIMIT 1").get();
} catch (e) {
  db.prepare("ALTER TABLE users ADD COLUMN cooldown_reset INTEGER DEFAULT 0").run();
}
// Migration: add wallet_balance to users if not exists
try {
  db.prepare("SELECT wallet_balance FROM users LIMIT 1").get();
} catch (e) {
  db.prepare("ALTER TABLE users ADD COLUMN wallet_balance REAL DEFAULT 0").run();
}
// Migration: add locked_balance to users if not exists
try {
  db.prepare("SELECT locked_balance FROM users LIMIT 1").get();
} catch (e) {
  db.prepare("ALTER TABLE users ADD COLUMN locked_balance REAL DEFAULT 0").run();
}

db.exec(`
  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    company TEXT,
    address TEXT,
    notes TEXT,
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER,
    customer_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    product TEXT NOT NULL,
    quantity INTEGER DEFAULT 1,
    unit_price REAL DEFAULT 0,
    total_price REAL DEFAULT 0,
    notes TEXT,
    status TEXT DEFAULT 'pendiente',
    source TEXT DEFAULT 'web',
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    type TEXT NOT NULL CHECK(type IN ('ingreso', 'costo')),
    amount REAL NOT NULL,
    description TEXT,
    category TEXT,
    confirmed INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id)
  );

  CREATE TABLE IF NOT EXISTS coop_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    role TEXT DEFAULT 'vendedor',
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS coop_sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    member_id INTEGER NOT NULL,
    commission_pct REAL DEFAULT 0,
    commission_amount REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sale_id) REFERENCES sales(id),
    FOREIGN KEY (sale_id) REFERENCES sales(id),
    FOREIGN KEY (member_id) REFERENCES coop_members(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT,
    message TEXT NOT NULL,
    read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    last_active DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS equipment (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    vendor TEXT,
    image_url TEXT,
    target_price REAL NOT NULL,
    category TEXT,
    active INTEGER DEFAULT 1,
    type TEXT DEFAULT 'product' CHECK(type IN ('product', 'good', 'service')),
    location TEXT,
    carrier TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migration: add new columns to equipment if they don't exist
try {
  db.prepare("SELECT type FROM equipment LIMIT 1").get();
} catch (e) {
  db.prepare("ALTER TABLE equipment ADD COLUMN type TEXT DEFAULT 'product' CHECK(type IN ('product', 'good', 'service'))").run();
}
try {
  db.prepare("SELECT location FROM equipment LIMIT 1").get();
} catch (e) {
  db.prepare("ALTER TABLE equipment ADD COLUMN location TEXT").run();
}
try {
  db.prepare("SELECT carrier FROM equipment LIMIT 1").get();
} catch (e) {
  db.prepare("ALTER TABLE equipment ADD COLUMN carrier TEXT").run();
}

db.exec(`
  CREATE TABLE IF NOT EXISTS deals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    equipment_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    target_amount REAL NOT NULL,
    funded_amount REAL DEFAULT 0,
    sale_price REAL,
    admin_commission REAL DEFAULT 0,
    status TEXT DEFAULT 'open' CHECK(status IN ('open','funded','purchased','sold','completed','cancelled')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    closed_at DATETIME,
    FOREIGN KEY (owner_id) REFERENCES users(id),
    FOREIGN KEY (equipment_id) REFERENCES equipment(id)
  );

  CREATE TABLE IF NOT EXISTS investments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    deal_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    amount REAL NOT NULL CHECK(amount > 0),
    profit REAL DEFAULT 0,
    payment_proof TEXT,
    payment_status TEXT DEFAULT 'pending' CHECK(payment_status IN ('pending','verified','rejected')),
    payout_status TEXT DEFAULT 'pending' CHECK(payout_status IN ('pending','ready','paid')),
    verified_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (deal_id) REFERENCES deals(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (verified_by) REFERENCES users(id)
  );
`);

// Migration: add sale_price column to deals if it doesn't exist
try {
  db.prepare("SELECT sale_price FROM deals LIMIT 1").get();
} catch (e) {
  db.prepare("ALTER TABLE deals ADD COLUMN sale_price REAL").run();
}

// Migration: add admin_commission column to deals if it doesn't exist
try {
  db.prepare("SELECT admin_commission FROM deals LIMIT 1").get();
} catch (e) {
  db.prepare("ALTER TABLE deals ADD COLUMN admin_commission REAL DEFAULT 0").run();
}

// Migration: add admin_commission_paid column to deals if it doesn't exist
try {
  db.prepare("SELECT admin_commission_paid FROM deals LIMIT 1").get();
} catch (e) {
  db.prepare("ALTER TABLE deals ADD COLUMN admin_commission_paid INTEGER DEFAULT 0").run();
}

// Migration: add payment_instructions column to deals if it doesn't exist
try {
  db.prepare("SELECT payment_instructions FROM deals LIMIT 1").get();
} catch (e) {
  db.prepare("ALTER TABLE deals ADD COLUMN payment_instructions TEXT").run();
}

// Seed electromagnetic pharma equipment
const equipmentExists = db.prepare('SELECT COUNT(*) as count FROM equipment').get();
if (equipmentExists.count === 0) {
  const equipmentData = [
    {
      name: 'MagPulse RF-3200',
      description: 'Sistema de pulsos electromagnéticos de radiofrecuencia para esterilización farmacéutica. Capacidad industrial de 3200W con control digital de frecuencia.',
      vendor: 'PharmaTech Industries (USA)',
      target_price: 12500,
      category: 'Esterilización'
    },
    {
      name: 'ElectroSep X-500',
      description: 'Separador electromagnético de alta intensidad para purificación de compuestos farmacéuticos. Filtrado de partículas metálicas sub-micrónicas.',
      vendor: 'BioMag Solutions (USA)',
      target_price: 8750,
      category: 'Separación'
    },
    {
      name: 'ThermoWave EM-1000',
      description: 'Calentador electromagnético por inducción para procesos de secado y granulación farmacéutica. Precisión de ±0.5°C.',
      vendor: 'WaveTech Medical (USA)',
      target_price: 15000,
      category: 'Calentamiento'
    },
    {
      name: 'MagMix Pro-750',
      description: 'Mezclador electromagnético sin contacto para formulaciones líquidas estériles. Eliminación total de contaminación cruzada.',
      vendor: 'SteriFlow Corp (USA)',
      target_price: 6200,
      category: 'Mezclado'
    },
    {
      name: 'PulseDetect QC-400',
      description: 'Detector electromagnético de control de calidad para inspección de cápsulas y tabletas. Detección de objetos metálicos de hasta 0.3mm.',
      vendor: 'QualityScan Inc (USA)',
      target_price: 4800,
      category: 'Control de Calidad'
    },
    {
      name: 'FluxDry EM-2000',
      description: 'Secador por microondas electromagnéticas para liofilización farmacéutica. Reducción de tiempo de secado en un 60%.',
      vendor: 'DryTech Pharma (USA)',
      target_price: 22000,
      category: 'Secado'
    }
  ];

  const insertEquip = db.prepare(`
    INSERT INTO equipment (name, description, vendor, target_price, category)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const eq of equipmentData) {
    insertEquip.run(eq.name, eq.description, eq.vendor, eq.target_price, eq.category);
  }
}

// Migration: add columns to existing tables if they don't have them
try { db.exec('ALTER TABLE orders ADD COLUMN client_id INTEGER REFERENCES clients(id)'); } catch (e) { }
try { db.exec('ALTER TABLE orders ADD COLUMN created_by INTEGER REFERENCES users(id)'); } catch (e) { }
try { db.exec('ALTER TABLE sales ADD COLUMN confirmed INTEGER DEFAULT 0'); } catch (e) { }

// Seed default admin user (password: admin123)
const crypto = require('crypto');
const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
if (!adminExists) {
  const hash = crypto.createHash('sha256').update('admin123').digest('hex');
  db.prepare(`
    INSERT INTO users (username, email, password_hash, full_name, role)
    VALUES ('admin', 'admin@alphabit.com', ?, 'Administrador', 'admin')
  `).run(hash);
}

// Seed second user (password: rafa123)
const rafaExists = db.prepare('SELECT id FROM users WHERE username = ?').get('rafa');
if (!rafaExists) {
  const hash = crypto.createHash('sha256').update('rafa123').digest('hex');
  db.prepare(`
    INSERT INTO users (username, email, password_hash, full_name, role)
    VALUES ('rafa', 'rafa@alphabit.com', ?, 'Rafa Gamez', 'admin')
  `).run(hash);
}

// Seed client user (password: cliente123)
const clientExists = db.prepare('SELECT id FROM users WHERE username = ?').get('cliente');
if (!clientExists) {
  const hash = crypto.createHash('sha256').update('cliente123').digest('hex');
  db.prepare(`
    INSERT INTO users (username, email, password_hash, full_name, role)
    VALUES ('cliente', 'cliente@gmail.com', ?, 'Cliente Prueba', 'user')
  `).run(hash);
}

module.exports = db;
