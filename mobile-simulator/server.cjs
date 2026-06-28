const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 5177;
const HTML_FILE = path.join(__dirname, 'index.html');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(HTML_FILE).pipe(res);
});

server.listen(PORT, () => {
  console.log(`\n  企业邮箱模拟器已启动\n  http://localhost:${PORT}\n`);
});
