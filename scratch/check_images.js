const fs = require('fs');
const path = require('path');

const files = [
  'assets/icon.png',
  'assets/adaptive-icon.png',
  'assets/splash-icon.png',
  'assets/favicon.png'
];

files.forEach(file => {
  const filePath = path.join(process.cwd(), file);
  if (fs.existsSync(filePath)) {
    const buffer = fs.readFileSync(filePath, { length: 8 });
    const header = buffer.toString('hex');
    console.log(`${file}: ${header}`);
    if (header.startsWith('89504e47')) {
      console.log(`${file} is a valid PNG`);
    } else if (header.startsWith('ffd8ff')) {
      console.log(`${file} is actually a JPEG`);
    } else {
      console.log(`${file} is unknown: ${header}`);
    }
  } else {
    console.log(`${file} does not exist`);
  }
});
