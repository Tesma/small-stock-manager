const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
    res.json({ msg: 'API is working...'})
});

app.listen(PORT, () => {
    console.log(`Server running in http://localhost:${PORT}`)
});