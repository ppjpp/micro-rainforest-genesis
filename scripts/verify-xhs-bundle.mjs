import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

const files = walkFiles(distDir);
if (files.length === 0) {
  console.error('[verify-xhs-bundle] dist/ is empty.');
  process.exit(1);
}

const errors = [];
let mainBundleBytes = 0;
let assetsBytes = 0;

for (const file of files) {
  const rel = path.relative(distDir, file).replace(/\\/g, '/');
  const size = fs.statSync(file).size;
  if (rel.startsWith('assets/')) {
    assetsBytes += size;
  } else {
    mainBundleBytes += size;
  }

  if (rel.endsWith('.map')) {
    errors.push(`Forbidden sourcemap file found: ${rel}`);
  }
  if (rel.endsWith('.wasm')) {
    errors.push(`Forbidden WASM file found: ${rel}`);
  }

  if (rel === 'index.html') {
    const html = fs.readFileSync(file, 'utf8');
    // Reject inline <script> bodies (only external <script ... src="..."></script> allowed)
    const scriptTags = html.match(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi) || [];
    for (const tag of scriptTags) {
      if (!/\bsrc\s*=/.test(tag) || !/<script\b[^>]*>\s*<\/script>/i.test(tag)) {
        errors.push(`Inline script found in index.html: ${tag.slice(0, 80)}`);
      }
    }
    if (/\son[a-z]+\s*=/i.test(html)) {
      errors.push('Inline event handler attribute (e.g. onclick=) found in index.html');
    }
    if (/javascript\s*:/i.test(html)) {
      errors.push('javascript: URI found in index.html');
    }
  }

  if (rel.endsWith('.js')) {
    const js = fs.readFileSync(file, 'utf8');
    const forbiddenChecks = [
      { name: 'navigator.clipboard', re: /\bnavigator\.clipboard\b/ },
      { name: 'requestFullscreen', re: /\brequestFullscreen\b/ },
      { name: 'WebSocket', re: /\bnew\s+WebSocket\b/ },
      { name: 'EventSource', re: /\bnew\s+EventSource\b/ },
    ];
    for (const chk of forbiddenChecks) {
      if (chk.re.test(js)) {
        errors.push(`Forbidden API (${chk.name}) detected in ${rel}`);
      }
    }
  }
}

const WARN_BUNDLE_BYTES = 1.20 * 1024 * 1024;
const MAX_BUNDLE_BYTES = 2.00 * 1024 * 1024;
const totalBytes = mainBundleBytes + assetsBytes;
const toMB = (bytes) => (bytes / (1024 * 1024)).toFixed(2);
console.log(
  `[verify-xhs-bundle] Main bundle: ${toMB(mainBundleBytes)} MB | assets/: ${toMB(assetsBytes)} MB | Total: ${toMB(
    totalBytes
  )} MB`
);

if (totalBytes > MAX_BUNDLE_BYTES) {
  errors.push(
    `Total bundle size ${toMB(totalBytes)} MB exceeds hard cap (${toMB(MAX_BUNDLE_BYTES)} MB).`
  );
} else if (totalBytes > WARN_BUNDLE_BYTES) {
  console.warn(
    `[verify-xhs-bundle] WARNING: Total bundle size ${toMB(totalBytes)} MB exceeds ${toMB(
      WARN_BUNDLE_BYTES
    )} MB warning threshold.`
  );
}

if (errors.length > 0) {
  console.error('[verify-xhs-bundle] Compliance errors:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log('[verify-xhs-bundle] All Xiaohongshu CSP & bundle checks passed.');
