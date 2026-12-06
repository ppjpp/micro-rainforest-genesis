import { defineConfig, type Plugin } from 'vite';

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
  plugins: [xhsSingleScriptHtmlPlugin()],
  esbuild: {
    target: 'es2017',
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
