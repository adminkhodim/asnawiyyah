const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const lines = fs.readFileSync(path.join(rootDir, 'js', 'admin.js'), 'utf8').split('\n');
const slice = (s, e) => lines.slice(s - 1, e).join('\n');

let content = [
    '// ==================== PUBLIC CMS READ-ONLY LOADERS ====================',
    '// Diekstrak untuk halaman publik (index.html) agar tetap ringan tanpa memuat js/admin.js',
    '',
    slice(1393, 1476),
    '',
    slice(2017, 2061),
    '',
    slice(3630, 3658),
    '',
    slice(3840, 3955),
    '',
    slice(4260, 4482)
].join('\n');

content = content.replace(/renderAdminUnitKegiatanList\(\);/g, "if (typeof renderAdminUnitKegiatanList === 'function') renderAdminUnitKegiatanList();");
content = content.replace(/renderAdminJadwalKegiatanList\(\);/g, "if (typeof renderAdminJadwalKegiatanList === 'function') renderAdminJadwalKegiatanList();");

const outPath = path.join(rootDir, 'js', 'public-cms.js');
fs.writeFileSync(outPath, content, 'utf8');
console.log('✅ js/public-cms.js created! Size:', fs.statSync(outPath).size, 'bytes');
