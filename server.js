const http = require('http');
const express = require('express');

const app = express();

const clientPath = `${__dirname}`;
console.log(`Serving static from ${clientPath}`)

app.use(express.static(clientPath));

const server = http.createServer(app);

server.on('error', (err) => {
    console.log(err);
})

server.listen(5000, () => {
    console.log('RPS started on 5000')
})