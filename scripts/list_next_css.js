const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', '.next');
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const list = [];
  function recurse(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      const stat = fs.statSync(p);
      if (stat.isDirectory()) recurse(p);
      else if (/\.css$/.test(f)) list.push(p);
    }
  }
  recurse(dir);
  return list;
}
console.log(walk(dir).slice(0, 50).join('\n'));
