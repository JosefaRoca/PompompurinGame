import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const jsFiles = [];

const collectJs = dir => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) collectJs(full);
        else if (entry.name.endsWith('.js')) jsFiles.push(full);
    }
};
collectJs(join(root, 'js'));

const issues = [];
for (const file of jsFiles) {
    try {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (error) {
        issues.push(`Sintaxis inválida en ${file}: ${error.stderr.toString().trim()}`);
    }
}

let checkedImports = 0;
for (const file of jsFiles) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
        const target = resolve(dirname(file), match[1]);
        checkedImports++;
        if (!existsSync(target)) issues.push(`Importación rota en ${file}: ${match[1]}`);
    }
}

const docFiles = ['index.html', 'style.css', 'manifest.webmanifest'];
let checkedRefs = 0;
for (const name of docFiles) {
    const text = readFileSync(join(root, name), 'utf8');
    for (const match of text.matchAll(/(?:\.\/)?(?:assets\/[\w.-]+|[\w.-]+\.(?:css|webmanifest|png|svg))/g)) {
        const target = resolve(root, match[0].replace(/^\.\//, ''));
        checkedRefs++;
        if (!existsSync(target)) issues.push(`Referencia rota en ${name}: ${match[0]}`);
    }
}

const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
const html = readFileSync(join(root, 'index.html'), 'utf8');

const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
for (const id of new Set(duplicates)) issues.push(`ID duplicado en index.html: ${id}`);
for (const img of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt=/.test(img[0])) issues.push('Imagen sin atributo alt en index.html');
}
for (const requiredMeta of ['<html lang="es">', '<title>', 'name="description"', 'rel="canonical"', 'property="og:image"']) {
    if (!html.includes(requiredMeta)) issues.push(`Falta en index.html: ${requiredMeta}`);
}

const ldJson = html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
if (!ldJson) issues.push('Falta JSON-LD VideoGame en index.html');
else {
    const data = JSON.parse(ldJson[1]);
    if (data['@type'] !== 'VideoGame') issues.push('JSON-LD no declara @type VideoGame');
}

const required = [
    'index.html', 'style.css', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml',
    'assets/cover-og.png', 'assets/apple-touch-icon.png', 'assets/favicon.svg',
    'assets/mochi-normal.svg', 'assets/mochi-happy.svg', 'assets/mochi-hurt.svg'
];
for (const name of required) {
    if (!existsSync(join(root, name))) issues.push(`Falta archivo requerido: ${name}`);
}
if (!manifest.icons?.length) issues.push('manifest.webmanifest sin iconos');

if (issues.length) {
    console.error(issues.join('\n'));
    process.exit(1);
}
console.log(`OK: ${jsFiles.length} módulos JS válidos, ${checkedImports} importaciones, ${checkedRefs} referencias, ${required.length} archivos requeridos.`);
