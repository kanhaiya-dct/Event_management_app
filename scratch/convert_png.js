const { Jimp } = require('jimp');
const path = require('path');

async function convert() {
  const files = [
    'assets/icon.png',
    'assets/adaptive-icon.png',
    'assets/splash-icon.png',
    'assets/favicon.png'
  ];

  for (const file of files) {
    const filePath = path.join(process.cwd(), file);
    try {
      const image = await Jimp.read(filePath);
      await image.write(filePath);
      console.log(`Converted ${file} to real PNG`);
    } catch (e) {
      console.error(`Failed to convert ${file}:`, e);
    }
  }
}

convert();
