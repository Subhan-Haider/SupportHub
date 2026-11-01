const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const target = process.argv[2];

if (target !== 'sqlite' && target !== 'postgres') {
  console.error('Usage: node scripts/switch-db.js [sqlite|postgres]');
  process.exit(1);
}

const sourceFile = target === 'sqlite' 
  ? path.join(__dirname, '../prisma/schema.sqlite.prisma')
  : path.join(__dirname, '../prisma/schema.postgres.prisma');

const targetFile = path.join(__dirname, '../prisma/schema.prisma');

fs.copyFileSync(sourceFile, targetFile);
console.log(`Prisma schema switched to: ${target}`);

try {
  console.log('Generating Prisma Client...');
  execSync('npx prisma generate', { stdio: 'inherit', cwd: path.join(__dirname, '..') });
  console.log(`Successfully generated Prisma client for ${target}!`);
} catch (err) {
  console.error('Error generating Prisma client:', err.message);
  process.exit(1);
}

