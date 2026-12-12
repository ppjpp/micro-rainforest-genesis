import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

function readPackageVersion(): string {
  try {
    const raw = readFileSync(new URL('./package.json', import.meta.url), 'utf8');
    const parsed = JSON.parse(raw) as { version?: string };
    return typeof parsed.version === 'string' && parsed.version.trim() ? parsed.version.trim() : '0.5.2';
  } catch {
    return '0.5.2';
  }
}

function readGitShortHash(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString('utf8')
      .trim();
  } catch {
    return '';
  }
}

const APP_VERSION = readPackageVersion();
const APP_BUILD_HASH = readGitShortHash();

/**
 * Ensures the production index.html loads the built single IIFE bundle via
 * an external <script defer src="./app.js"> with zero inline scripts or modulepreload tags,
 * strictly satisfying Xiaohongshu Mini-Tool CSP & Chrome 61 compatibility.
 */
function xhsSingleScriptHtmlPlugin(): Plugin {
  return {
    name: 'xhs-single-script-html',
    enforce: 'post',
    transformIndexHtml(html, ctx) {
      if (!ctx.bundle) return html;
      let jsFile = '';
      let cssFile = '';
      for (const [fileName, chunk] of Object.entries(ctx.bundle)) {
        if (chunk.type === 'chunk' && chunk.isEntry) {
          jsFile = fileName;
        } else if (chunk.type === 'asset' && fileName.endsWith('.css')) {
          cssFile = fileName;
        }
      }
      let out = html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<link\b[^>]*rel=["']modulepreload["'][^>]*>/gi, '');
      if (cssFile && !out.includes(cssFile)) {
        out = out.replace('</head>', `  <link rel="stylesheet" href="./${cssFile}">\n</head>`);
      }
      if (jsFile) {
        out = out.replace('</body>', `  <script defer src="./${jsFile}"></script>\n</body>`);
      }
      return out;
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
    __APP_BUILD_HASH__: JSON.stringify(APP_BUILD_HASH),
  },
  plugins: [xhsSingleScriptHtmlPlugin()],
  esbuild: {
    target: 'es2017',
    legalComments: 'none',
    drop: ['debugger'],
  },
  build: {
    target: ['es2017', 'chrome61'],
    cssTarget: 'chrome61',
    sourcemap: false,
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        format: 'iife',
        name: 'MicroRainforestApp',
        inlineDynamicImports: true,
        entryFileNames: 'app.[hash].js',
        assetFileNames: 'style.[hash][extname]',
      },
    },
  },
});
