const http = require('http');
const ports = [3000, 3001];
(async () => {
  for (const port of ports) {
    await new Promise((resolve) => {
      const req = http.get({ hostname: '127.0.0.1', port, path: '/', timeout: 2000 }, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          console.log('PORT', port, 'STATUS', res.statusCode);
          console.log(data.slice(0, 800));
          resolve();
        });
      });
      req.on('error', (err) => {
        console.log('PORT', port, 'ERROR', err.message);
        resolve();
      });
      req.on('timeout', () => {
        req.destroy();
        console.log('PORT', port, 'TIMEOUT');
        resolve();
      });
    });
  }
})();
