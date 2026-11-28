const http = require('http'), fs = require('fs'), path = require('path')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }
http.createServer((req, res) => { const f = path.join(__dirname, decodeURIComponent(req.url.split('?')[0]))
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end('nf'); return } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(d) }) }).listen(4599)
