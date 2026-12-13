import { defineConfig } from 'astro/config';
import pixelCamp from './integration.mjs';

const assetsPrefix = process.env.ASSETS_BASE_URL;

export default defineConfig({
  base: process.env.SITE_BASE || '/',
  integrations: [pixelCamp()],
  build: assetsPrefix ? { assetsPrefix, inlineStylesheets: 'never' } : {},
});
