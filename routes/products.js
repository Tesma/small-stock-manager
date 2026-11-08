const express = require('express');
const pool = require('../db');

const router = express.Router();

// gets the id and turn into a number, returns null if invalid
function readId(req) {
    const id = Number(req.params.id);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function catchCUError(error, res) {
        var _msg = 'Internal error'
        var _code = 500
        switch (error) {
            case '23505':
                    _code = 409
                    _msg = 'SKU already exists'
                break;
        
            case '23514':
                _code = 400
                _msg = 'Invalid value (cant be negative)';
                break;
        }

        if (_code === 500) {
            console.error(error)
            return res.status(_code).json({error: _msg})
        }

    return res.status(_code).json({error: _msg})
}

//create: post /products
router.post('/', async (req, res) => {
    const { sku, pname, pdesc, un, cost_price, sell_price } = req.body;

    if (!sku || !pname) {
        return res.status(400).json({ error: 'sku and name are required'})
    }

    try {
        const result = await pool.query(
            `INSERT INTO products (sku, pname, pdesc, un, cost_price, sell_price)
            VALUES ($1, $2, $3, COALESCE($4, 'un'), COALESCE($5::numeric, 0), COALESCE($6::numeric, 0))
            RETURNING *`,
            [sku, pname, pdesc, un, cost_price, sell_price]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        return catchCUError(error, res);
    }
})

//read: GET /products
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM products WHERE active = TRUE ORDER BY id'
        );
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({error: 'Internal error'})
    }
});

//read from id: GET /products/:id
router.get('/:id', async (req, res) => {
    const id = readId(req)
    if (!id) return res.status(400).json( {error: 'invalid id'});

    try {
        const result = await pool.query('SELECT * FROM products WHERE id = $1',[id])
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found'})
        }
        res.json(result.rows[0])
    } catch(error) {
        console.error(error)
        res.status(500).json({ error: 'internal error'})
    }
});

//update: PUT /products/:id
router.put('/:id', async(req, res) => {
    const id = readId(req);
    if (!id) return res.status(400).json({ error: 'invalid id'})

    const { sku, pname, pdesc, un, cost_price, sell_price } = req.body;
    if (!sku || !pname) {
        return res.status(400).json({error: 'sku and name are required'})
    }

    try {
        const result = await pool.query(
            `UPDATE products
            SET sku = $1, pname = $2, pdesc = $3, un = COALESCE($4, 'un'), cost_price = COALESCE($5::numeric, 0), sell_price = COALESCE($6::numeric, 0)
            WHERE id = $7
            RETURNING *
            `,
            [sku, pname, pdesc, un, cost_price, sell_price, id]  
        );

        if (result.rows.length === 0) {
            return res.status(404).json({error: 'product not found'})
        }
        res.json(result.rows[0])
    } catch (error) {
        return catchCUError(error, res)
    }
})

//DELETE: DELETE /products/:id
router.delete('/:id', async (req, res) => {
    const id = readId(req);
    if (!id) return res.status(400).json({ error: 'invalid id'})
    
    try {
        const result = await pool.query(
            'UPDATE products SET active = FALSE WHERE id = $1 RETURNING id',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({error: 'Product not found'})
        }
        res.status(204).send();
    } catch (error) {
        console.error(error)
        res.status(500).json({error: 'Internal error'})
    }
})

module.exports = router;