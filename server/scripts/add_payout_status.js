const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'alphabit.db');
const db = new Database(dbPath);

console.log('Starting migration to add payout_status to investments...');

try {
    // Disable foreign keys
    db.pragma('foreign_keys = OFF');
    console.log('Foreign keys disabled.');

    // 0. Ensure clean state
    db.exec("DROP TABLE IF EXISTS investments_old");

    db.transaction(() => {
        // 1. Rename existing table
        db.exec("ALTER TABLE investments RENAME TO investments_old");

        // 2. Create new table with payout_status
        db.exec(`
            CREATE TABLE investments (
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
            )
        `);

        // 3. Copy data
        // We'll use a dynamic query to copy only existing columns
        const oldColumns = db.prepare("PRAGMA table_info(investments_old)").all().map(c => c.name);
        const newColumns = ['id', 'deal_id', 'user_id', 'amount', 'profit', 'payment_proof', 'payment_status', 'verified_by', 'created_at'];

        // payout_status is new, so it won't be in oldColumns. It will default to 'pending'.

        const commonColumns = newColumns.filter(c => oldColumns.includes(c));
        const columnsStr = commonColumns.join(', ');

        console.log(`Copying columns: ${columnsStr}`);

        db.exec(`
            INSERT INTO investments (${columnsStr})
            SELECT ${columnsStr}
            FROM investments_old
        `);

        // 4. Drop old table
        db.exec("DROP TABLE investments_old");

        console.log('Migration successful: investments table updated with payout_status.');
    })();
} catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
}
