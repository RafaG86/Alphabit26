const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'alphabit.db');
const db = new Database(dbPath);

console.log('Starting migration to update deals status constraint...');

try {
    // Disable foreign keys
    db.pragma('foreign_keys = OFF');
    console.log('Foreign keys disabled.');

    // 0. Ensure clean state
    db.exec("DROP TABLE IF EXISTS deals_old");

    db.transaction(() => {
        // 1. Rename existing table
        db.exec("ALTER TABLE deals RENAME TO deals_old");

        // 2. Create new table with updated CHECK constraint
        db.exec(`
            CREATE TABLE deals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                owner_id INTEGER NOT NULL,
                equipment_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                target_amount REAL NOT NULL,
                funded_amount REAL DEFAULT 0,
                sale_price REAL,
                status TEXT DEFAULT 'open' CHECK(status IN ('open','funded','purchased','sold','completed','cancelled')),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                closed_at DATETIME,
                FOREIGN KEY (owner_id) REFERENCES users(id),
                FOREIGN KEY (equipment_id) REFERENCES equipment(id)
            )
        `);

        // 3. Copy data
        // Note: We need to handle 'sale_price' column presence check or just copy what exists.
        // The previous schema might or might not have sale_price depending on when it was created.
        // But the current db.js defines it.
        // Let's inspect columns of deals_old just in case, or blindly copy common columns.
        // Safest is to explicitly list columns that definitely exist.
        // From db.js: owner_id, equipment_id, title, description, target_amount, funded_amount, sale_price, status, created_at, closed_at

        // We'll use a dynamic query to copy only existing columns to avoid errors if sale_price is missing in old table
        const oldColumns = db.prepare("PRAGMA table_info(deals_old)").all().map(c => c.name);
        const newColumns = ['id', 'owner_id', 'equipment_id', 'title', 'description', 'target_amount', 'funded_amount', 'sale_price', 'status', 'created_at', 'closed_at'];

        const commonColumns = newColumns.filter(c => oldColumns.includes(c));
        const columnsStr = commonColumns.join(', ');

        console.log(`Copying columns: ${columnsStr}`);

        db.exec(`
            INSERT INTO deals (${columnsStr})
            SELECT ${columnsStr}
            FROM deals_old
        `);

        // 4. Drop old table
        db.exec("DROP TABLE deals_old");

        console.log('Migration successful: deals table updated with new status values.');
    })();
} catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
}
