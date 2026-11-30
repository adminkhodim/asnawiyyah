const fs = require('fs');
const path = require('path');

const backupPath = path.join(__dirname, '..', 'legacy', 'index_monolith_backup.html');
const lines = fs.readFileSync(backupPath, 'utf8').split('\n');

function checkSlice(name, start, end) {
    const html = lines.slice(start - 1, end).join('\n');
    const open = (html.match(/<div\b/gi) || []).length;
    const close = (html.match(/<\/div>/gi) || []).length;
    if (open !== close) {
        console.log(`⚠️  [${name}] (${start}-${end}): <div=${open}, </div>=${close}, diff=${open - close}`);
    } else {
        console.log(`✅ [${name}] (${start}-${end}): balanced (${open})`);
    }
}

checkSlice('page-admin', 7705, 16174);
checkSlice('modal-detail-alumni', 16558, 16692);
checkSlice('modal-auth-admin', 16693, 16833);
checkSlice('modal-auth-pengasuh', 17029, 17076);
checkSlice('perpulangan & kedisiplinan', 17409, 18129);
checkSlice('admin modals', 18130, 22868);
checkSlice('qr & notif', 22869, 23045);
checkSlice('crop & inline img', 23153, 23337);
checkSlice('online users', 23338, 23408);
checkSlice('jadwal kegiatan', 23457, 23575);
checkSlice('notif dropdown', 24529, 24586);
