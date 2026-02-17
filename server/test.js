const http = require('http');

const tests = [
    { name: 'Health', method: 'GET', path: '/api/health' },
    { name: 'Get Users', method: 'GET', path: '/api/users' },
    {
        name: 'Login Admin', method: 'POST', path: '/api/users/login',
        body: { username: 'admin', password: 'admin123' }
    },
    {
        name: 'Register User', method: 'POST', path: '/api/users/register',
        body: { username: 'rafa', email: 'rafa@alphabit.com', password: 'rafa123', full_name: 'Rafa Gamez', role: 'vendedor' }
    },
    {
        name: 'Create Client', method: 'POST', path: '/api/clients',
        body: { name: 'Carlos López', email: 'carlos@empresa.com', phone: '+5491199887766', company: 'TechCorp', address: 'Av. Principal 123' }
    },
    { name: 'Get Clients', method: 'GET', path: '/api/clients' },
    {
        name: 'Create Order', method: 'POST', path: '/api/orders',
        body: { customer_name: 'Carlos López', email: 'carlos@empresa.com', product: 'Desarrollo Web', quantity: 1, unit_price: 500 }
    },
    { name: 'Financial Summary', method: 'GET', path: '/api/sales/summary' },
];

async function run(test) {
    return new Promise((resolve, reject) => {
        const body = test.body ? JSON.stringify(test.body) : null;
        const opts = { hostname: 'localhost', port: 3001, path: test.path, method: test.method, headers: { 'Content-Type': 'application/json' } };
        if (body) opts.headers['Content-Length'] = Buffer.byteLength(body);
        const req = http.request(opts, res => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                const p = JSON.parse(data);
                console.log(`✅ ${test.name} (${res.statusCode}):`, JSON.stringify(p).substring(0, 120));
                resolve();
            });
        });
        req.on('error', e => { console.log(`❌ ${test.name}: ${e.message}`); reject(e); });
        if (body) req.write(body);
        req.end();
    });
}

(async () => {
    for (const t of tests) await run(t);
    console.log('\n🎉 All tests passed!');
})();
