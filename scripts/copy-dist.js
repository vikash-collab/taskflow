const fs = require('fs');
const path = require('path');

const src = path.resolve(__dirname, '..', 'frontend', 'dist');
const dest = path.resolve(__dirname, '..', 'backend', 'public');

function copyDir(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) {
    console.error('Source dist not found:', srcDir);
    process.exit(1);
  }
  if (fs.existsSync(destDir)) {
    fs.rmSync(destDir, { recursive: true, force: true });
  }
  fs.mkdirSync(destDir, { recursive: true });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

copyDir(src, dest);
console.log('Copied frontend/dist to backend/public');
