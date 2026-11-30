const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');

function auditHtmlFile(relPath) {
    console.log(`\n=======================================================`);
    console.log(`🔍 AUDITING: ${relPath}`);
    console.log(`=======================================================`);

    const fullPath = path.join(rootDir, relPath);
    if (!fs.existsSync(fullPath)) {
        console.error(`❌ FILE NOT FOUND: ${relPath}`);
        return;
    }

    const html = fs.readFileSync(fullPath, 'utf8');

    // 1. Check Duplicate IDs
    const idRegex = /\bid=["']([^"']+)["']/g;
    const idCounts = {};
    let m;
    while ((m = idRegex.exec(html)) !== null) {
        idCounts[m[1]] = (idCounts[m[1]] || 0) + 1;
    }
    const duplicates = Object.entries(idCounts).filter(([, count]) => count > 1);
    if (duplicates.length > 0) {
        console.warn(`⚠️  Duplicate IDs found (${duplicates.length}):`);
        duplicates.slice(0, 15).forEach(([id, count]) => console.warn(`   - #${id} (${count}x)`));
    } else {
        console.log(`✅ Tidak ada duplicate ID.`);
    }

    // 2. Check Loaded Scripts
    const scriptRegex = /<script[^>]+src=["']([^"']+)["']/g;
    const loadedScripts = [];
    const missingScripts = [];
    while ((m = scriptRegex.exec(html)) !== null) {
        const src = m[1].split('?')[0];
        if (src.startsWith('http')) {
            loadedScripts.push({ src, external: true });
        } else {
            const scriptPath = path.join(rootDir, src);
            if (fs.existsSync(scriptPath)) {
                loadedScripts.push({ src, external: false, content: fs.readFileSync(scriptPath, 'utf8') });
            } else {
                missingScripts.push(src);
            }
        }
    }

    if (missingScripts.length > 0) {
        console.error(`❌ Missing local scripts:`, missingScripts);
    } else {
        console.log(`✅ Semua ${loadedScripts.filter(s => !s.external).length} script lokal ditemukan.`);
    }

    // Collect all function definitions in loaded scripts + inline scripts
    const inlineScriptRegex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
    let combinedJs = loadedScripts.filter(s => !s.external).map(s => s.content).join('\n');
    while ((m = inlineScriptRegex.exec(html)) !== null) {
        combinedJs += '\n' + m[1];
    }

    const definedFuncs = new Set();
    const funcDefRegex1 = /(?:async\s+)?function\s+([a-zA-Z0-9_$]+)\s*\(/g;
    const funcDefRegex2 = /(?:window\.)?([a-zA-Z0-9_$]+)\s*=\s*(?:async\s+)?function\b/g;
    const funcDefRegex3 = /(?:const|let|var)\s+([a-zA-Z0-9_$]+)\s*=\s*(?:async\s+)?\(/g;
    while ((m = funcDefRegex1.exec(combinedJs)) !== null) definedFuncs.add(m[1]);
    while ((m = funcDefRegex2.exec(combinedJs)) !== null) definedFuncs.add(m[1]);
    while ((m = funcDefRegex3.exec(combinedJs)) !== null) definedFuncs.add(m[1]);

    // 3. Check onclick / onsubmit / onchange handlers
    const handlerRegex = /\bon(?:click|change|submit|input)=["']([^"']+)["']/g;
    const calledFuncs = new Set();
    const ignored = new Set(['event', 'this', 'if', 'return', 'window', 'document', 'console', 'alert', 'confirm', 'history', 'localStorage', 'sessionStorage']);
    while ((m = handlerRegex.exec(html)) !== null) {
        const code = m[1];
        const fnCallRegex = /\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/g;
        let fm;
        while ((fm = fnCallRegex.exec(code)) !== null) {
            const fnName = fm[1];
            if (!ignored.has(fnName) && !code.includes('.' + fnName + '(')) {
                calledFuncs.add(fnName);
            }
        }
    }

    const missingFuncs = [];
    calledFuncs.forEach(fn => {
        if (!definedFuncs.has(fn)) {
            missingFuncs.push(fn);
        }
    });

    if (missingFuncs.length > 0) {
        console.error(`❌ Fungsi dipanggil di HTML tapi TIDAK ADA di script halaman ini (${missingFuncs.length}):`);
        missingFuncs.forEach(fn => console.error(`   - ${fn}()`));
    } else {
        console.log(`✅ Semua ${calledFuncs.size} fungsi event handler HTML terdefinisi dengan lengkap!`);
    }

    // 4. Check HTML Tag Balance (div)
    const openDivs = (html.match(/<div\b/gi) || []).length;
    const closeDivs = (html.match(/<\/div>/gi) || []).length;
    if (openDivs !== closeDivs) {
        console.warn(`⚠️  Div tag imbalance: <div=${openDivs}, </div>=${closeDivs} (selisih ${openDivs - closeDivs})`);
    } else {
        console.log(`✅ Tag <div> seimbang (${openDivs} pasang).`);
    }
}

auditHtmlFile('index.html');
auditHtmlFile('app/index.html');
auditHtmlFile('admin/index.html');
