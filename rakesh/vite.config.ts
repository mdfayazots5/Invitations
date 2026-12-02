import {defineConfig, type Plugin} from 'vite';
import {C} from './src/invite.config.ts';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ogImage = process.env.URL ? new URL('og-image.jpg', process.env.URL).href : '/og-image.jpg';

const inviteMeta = (): Plugin => ({
  name: 'invite-meta',
  transformIndexHtml: (html) => html
    .replace(/%TITLE%/g, escape(C.title))
    .replace(/%OG_DESCRIPTION%/g, escape(C.description))
    .replace(/%OG_IMAGE%/g, escape(ogImage)),
});

const versionFile = (): Plugin => ({
  name: 'version-file',
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'version.json',
      source: JSON.stringify({commit: process.env.COMMIT_REF ?? 'local', builtAt: new Date().toISOString()}),
    });
  },
});

export default defineConfig({
  plugins: [inviteMeta(), versionFile()],
  build: {target: 'es2020'},
  preview: {port: 4173, strictPort: true},
  server: {fs: {allow: ['..']}},
  define: {__COMMIT__: JSON.stringify(process.env.COMMIT_REF ?? 'local')},
});
