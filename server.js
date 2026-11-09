const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

//work test
app.get('/', (req, res) => { res.json({ msg: 'API is working...'}) });

app.use('/products', require('./routes/products.js'));
app.use('/pmove', require('./routes/pmove.js'))

//db health test
const pool = require('./db')
app.get('/health', async (req,res) => {
    try {
        const result = await pool.query('SELECT NOW() AS now');
        res.json({ db: 'connected', time: result.rows[0].now});
    } catch (error) {
        console.error(error);
       res.status(500).json({db: 'error', detail: error.message});
    }
})


app.listen(PORT, () => {
    console.log(`Server running in http://localhost:${PORT}`)
});