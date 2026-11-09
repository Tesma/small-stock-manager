const express = require('express')
const pool = require('../db')

const router = express.Router();

//POST /pmove
router.post('/', async(req, res) => {
    const {product_id, mtype, amount, obs } = req.body;

    if (!Number.isInteger(product_id) || product_id <= 0) {
        return res.status(400).json({ error: 'product_id is invalid'})
    }
    if (mtype !== 'IN' && mtype !== 'OUT') {
        return res.status(400).json({error: 'type must be IN or OUT'});
    }

    if (!Number.isInteger(amount) || amount <= 0) {
        return res.status(400).json({ error: 'amount must be an integer'})
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        //lock the line
        const product = await client.query(
            'SELECT id, active FROM products WHERE id = $1 FOR UPDATE',
            [product_id]
        );
        if (product.rows.length === 0 || !product.rows[0].active) {
            await client.query('ROLLBACK')
            return res.status(404).json({error: 'Product not found'})
        }

        if (mtype === 'OUT') {
            const balanceRes = await client.query(
                `SELECT COALESCE(SUM(CASE WHEN mtype = 'IN' THEN amount ELSE -amount END), 0)::int AS balance
                FROM pmove WHERE product_id = $1
                `,
                [product_id]
            )

            const balance = balanceRes.rows[0].balance;
            if (balance < amount) {
                await client.query('ROLLBACK');
                return res.status(409).json({
                    error: 'Negative balance',
                    current_balance: balance,
                    required_amount: amount,
                });
            }
        };

        const inserted = await client.query(
            `INSERT INTO pmove (product_id, mtype, amount, obs)
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [product_id, mtype, amount, obs]
        );

        await client.query('COMMIT');
        res.status(201).json(inserted.rows[0])
    } catch (error) {
        await client.query('ROLLBACK')
        console.error(error);
        res.status(500).json({ error: 'internal error'});
    } finally {
        client.release();
    }
})

//GET /pmove?product_id=1
router.get('/', async(req, res) => {
    try {
        const productId = req.query.product_id;
        let result;

        if (productId !== undefined) {
            const id = Number(productId)
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ error: 'Invalid product_id'})
            }
            result = await pool.query(
                'SELECT * FROM pmove WHERE product_id = $1 ORDER BY id DESC',
                [id]
            );
        } else {
            result = await pool.query('SELECT * FROM pmove ORDER BY id DESC');
        }
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'internal error'});
    }
})

module.exports = router;