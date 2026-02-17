const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
    try {
        // Fetch current TRM from official open data (Socrata API)
        const response = await fetch('https://www.datos.gov.co/resource/32sa-8yy3.json?$limit=1&$order=vigenciahasta%20DESC');
        if (!response.ok) throw new Error('Failed to fetch TRM');

        const data = await response.json();
        if (data && data.length > 0 && data[0].valor) {
            res.json({ value: parseFloat(data[0].valor) });
        } else {
            // Fallback value if API fails or returns empty
            res.json({ value: 4150 });
        }
    } catch (err) {
        console.error('TRM Fetch Error:', err.message);
        // Fallback value on error
        res.json({ value: 4150 });
    }
});

module.exports = router;
