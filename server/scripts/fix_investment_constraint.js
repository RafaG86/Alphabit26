const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'alphabit.db');
const db = new Database(dbPath);

console.log('Starting migration to remove CHECK(amount >= 10) constraint...');

try {
    db.transaction(() => {
        // 1. Rename existing table
        db.exec("ALTER TABLE investments RENAME TO investments_old");

        // 2. Create new table with relaxed constraint (amount > 0)
        db.exec(`
            CREATE TABLE investments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                deal_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                amount REAL NOT NULL CHECK(amount > 0),
                profit REAL DEFAULT 0,
                payment_proof TEXT,
                payment_status TEXT DEFAULT 'pending' CHECK(payment_status IN ('pending','verified','rejected')),
                verified_by INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (deal_id) REFERENCES deals(id),
                FOREIGN KEY (user_id) REFERENCES users(id),
                FOREIGN KEY (verified_by) REFERENCES users(id)
            )
        `);

        // 3. Copy data
        db.exec(`
            INSERT INTO investments (id, deal_id, user_id, amount, profit, payment_proof, payment_status, verified_by, created_at)
            SELECT id, deal_id, user_id, amount, profit, payment_proof, payment_status, verified_by, created_at
            FROM investments_old
        `);

        // 4. Drop old table
        db.exec("DROP TABLE investments_old");

        console.log('Migration successful: investments table updated.');
    })();
} catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
}
