import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const RETREAT_TITLE = 'Shawarma Retreat ’26 — FBAMSSA Tickets';
const RETREAT_DESC =
  'Faculty of Basic Medical Sciences (FBAMSSA, University of Jos) presents Shawarma Retreat ’26 with the Minister of Social Affairs. Tickets are ₦3,500 a seat.';

function retreatSiteOrigin(): string {
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return 'https://cybernexus-store.vercel.app';
}

function shawarmaRetreatHtmlPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'shawarma-retreat-html',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const indexPath = path.resolve(outDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;

      const origin = retreatSiteOrigin();
      const pageUrl = `${origin}/shawarma-retreat`;
      const ogImageUrl = `${origin}/shawarma-retreat/og.jpg`;

      let html = fs.readFileSync(indexPath, 'utf8');

      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${RETREAT_TITLE}</title>`)
        .replace(/<link\s+rel="icon"\s+type="image\/svg\+xml"[^>]*>/i, '<link rel="icon" type="image/svg+xml" href="/shawarma-retreat/mark.svg" />')
        .replace(/<link\s+rel="icon"\s+type="image\/png"[^>]*>\s*/i, '')
        .replace(/<link\s+rel="apple-touch-icon"[^>]*>/i, '<link rel="apple-touch-icon" href="/shawarma-retreat/og.jpg" />')
        .replace(/<meta\s+name="author"[^>]*>\s*/i, '')
        .replace(/<meta\s+name="description"[\s\S]*?\/>/i, `<meta name="description" content="${RETREAT_DESC}" />`)
        .replace(/<meta\s+name="theme-color"[^>]*>/i, '<meta name="theme-color" content="#ff4d00" />')
        .replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${pageUrl}" />`)
        .replace(/<meta\s+property="og:site_name"[^>]*>/i, '<meta property="og:site_name" content="Shawarma Retreat ’26 · FBAMSSA" />')
        .replace(/<meta\s+property="og:title"[^>]*>/i, `<meta property="og:title" content="${RETREAT_TITLE}" />`)
        .replace(/<meta\s+property="og:description"[\s\S]*?\/>/i, `<meta property="og:description" content="${RETREAT_DESC}" />`)
        .replace(/<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${pageUrl}" />`)
        .replace(/<meta\s+property="og:image"[^>]*>/i, `<meta property="og:image" content="${ogImageUrl}" />\n    <meta property="og:image:type" content="image/jpeg" />\n    <meta property="og:image:alt" content="Shawarma Retreat ’26 — FBAMSSA, University of Jos" />`)
        .replace(/<meta\s+property="og:image:width"[^>]*>/i, '<meta property="og:image:width" content="819" />')
        .replace(/<meta\s+property="og:image:height"[^>]*>/i, '<meta property="og:image:height" content="1024" />')
        .replace(/<meta\s+name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${RETREAT_TITLE}" />`)
        .replace(/<meta\s+name="twitter:description"[\s\S]*?\/>/i, `<meta name="twitter:description" content="${RETREAT_DESC}" />`)
        .replace(/<meta\s+name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${ogImageUrl}" />`);

      fs.writeFileSync(path.resolve(outDir, 'shawarma-retreat.html'), html, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), shawarmaRetreatHtmlPlugin()],
  server: {
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
});
