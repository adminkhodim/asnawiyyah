const fs = require('fs');
const content = fs.readFileSync('app/index.html', 'utf8');

const requiredIds = [
    'main-mobile-header',
    'mobile-bottom-nav',
    'page-beranda',
    'page-ibadah',
    'page-kabar',
    'page-kalender',
    'page-pengaturan',
    'admin-control-center-grid',
    'pengasuh-control-center-grid',
    'modal-auth-parent',
    'modal-tahfidz-detail',
    'modal-perpulangan-form',
    'toastMessage'
];

console.log('Checking required IDs in app/index.html:');
let allPassed = true;
requiredIds.forEach(id => {
    const exists = content.includes('id="' + id + '"');
    console.log((exists ? '✅' : '❌') + ' id=' + id);
    if (!exists) allPassed = false;
});

const hasHeavyPageAdmin = content.includes('id="page-admin"');
console.log((!hasHeavyPageAdmin ? '✅' : '❌') + ' page-admin desktop diisolasi (tidak ada di app/index.html)');

if (allPassed && !hasHeavyPageAdmin) {
    console.log('\n🎉 Semua ID esensial PWA SuperApp lengkap di app/index.html!');
} else {
    console.error('\n❌ Ada masalah pada app/index.html!');
    process.exit(1);
}
