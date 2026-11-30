const fs = require('fs');
const content = fs.readFileSync('admin/index.html', 'utf8');

const requiredIds = [
    'page-admin',
    'admin-sidebar',
    'admin-menu-hub',
    'admin-view-santri',
    'admin-view-tahfidz',
    'modal-auth-admin',
    'modal-auth-pengasuh',
    'modal-admin-student',
    'modal-catat-kedisiplinan',
    'modal-perpulangan-approval',
    'toastMessage',
    'admin-notif-dropdown'
];

console.log('Checking required IDs in admin/index.html:');
let allPassed = true;
requiredIds.forEach(id => {
    const exists = content.includes('id="' + id + '"');
    console.log((exists ? '✅' : '❌') + ' id=' + id);
    if (!exists) allPassed = false;
});

if (allPassed) {
    console.log('\n🎉 Semua ID esensial admin lengkap di admin/index.html!');
} else {
    console.error('\n❌ Ada ID yang hilang!');
    process.exit(1);
}
