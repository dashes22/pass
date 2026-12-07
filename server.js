const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const routes = require('./src/routes');

const app = express();

app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true 
}));
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser()); 
app.use(express.static(__dirname)); // Раздача index.html и script.js
app.use('/', routes);

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
    console.log(`http://localhost:${PORT}`);
    console.log('Частые пароли проверяются через библиотеку common-password');
});