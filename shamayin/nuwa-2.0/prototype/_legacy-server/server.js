const http = require('http');
const fs = require('fs');
const path = require('path');
const root = 'C:/Users/casey/.openclaw-autoclaw/agents/or/workspace/shamayin';

const server = http.createServer(function(req, res) {
  var url = req.url;
  if (url === '/') url = '/index.html';
  // 解码 URL
  url = decodeURIComponent(url);
  var filePath = path.join(root, url);
  
  var ext = path.extname(filePath);
  var mime = 'text/plain';
  if (ext === '.html') mime = 'text/html';
  else if (ext === '.js') mime = 'text/javascript';
  else if (ext === '.css') mime = 'text/css';
  else if (ext === '.json') mime = 'application/json';
  else if (ext === '.png') mime = 'image/png';
  else if (ext === '.jpg' || ext === '.jpeg') mime = 'image/jpeg';
  
  try {
    var content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': mime + '; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(content);
  } catch(e) {
    res.writeHead(404);
    res.end('Not found: ' + url);
  }
});

server.listen(8910, '0.0.0.0', function() {
  var os = require('os');
  var nets = os.networkInterfaces();
  var ip = '127.0.0.1';
  for (var name in nets) {
    for (var i = 0; i < nets[name].length; i++) {
      var net = nets[name][i];
      if (net.family === 'IPv4' && !net.internal) { ip = net.address; }
    }
  }
  console.log('SERVER_READY ' + ip);
});
