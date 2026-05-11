// Script to generate PWA icons and save them to /icons/ folder
// Run this once with Node.js: node generate-icons.js
// OR just open generate-icons.html in browser

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const sizes = [72, 96, 128, 192, 512];
const iconsDir = path.join(__dirname, 'icons');

if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir);

sizes.forEach(size => {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#0a0f1e';
    ctx.beginPath();
    const r = size * 0.22;
    ctx.moveTo(r, 0); ctx.lineTo(size - r, 0);
    ctx.arcTo(size, 0, size, r, r);
    ctx.lineTo(size, size - r);
    ctx.arcTo(size, size, size - r, size, r);
    ctx.lineTo(r, size);
    ctx.arcTo(0, size, 0, size - r, r);
    ctx.lineTo(0, r);
    ctx.arcTo(0, 0, r, 0, r);
    ctx.closePath();
    ctx.fill();

    // GM Text
    ctx.fillStyle = '#a78bfa';
    ctx.font = `bold ${size * 0.35}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#a78bfa';
    ctx.shadowBlur = size * 0.08;
    ctx.fillText('GM', size / 2, size * 0.42);

    // PRO text
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `bold ${size * 0.13}px Arial`;
    ctx.fillText('PRO', size / 2, size * 0.68);

    const buffer = canvas.toBuffer('image/png');
    const outPath = path.join(iconsDir, `icon-${size}.png`);
    fs.writeFileSync(outPath, buffer);
    console.log(`Created: icon-${size}.png`);
});

console.log('All icons generated in /icons/ folder!');
