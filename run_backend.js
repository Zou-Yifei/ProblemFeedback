const { execSync } = require('child_process');
const path = require('path');

process.chdir(path.join(__dirname, 'server'));

try {
  execSync('npx tsx src/index.ts', { stdio: 'inherit' });
} catch (e) {
  console.error(e);
}