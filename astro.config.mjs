import mdx from '@astrojs/mdx';
import { defineConfig, fontProviders } from 'astro/config';

const assetsPrefix = process.env.ASSETS_BASE_URL;

export default defineConfig({
  base: process.env.SITE_BASE || '/',
  integrations: [mdx()],
  build: assetsPrefix ? { assetsPrefix, inlineStylesheets: 'never' } : {},
  fonts: [{
    name: 'Barlow Condensed',
    cssVariable: '--font-barlow-condensed',
    provider: fontProviders.local(),
    display: 'swap',
    fallbacks: [],
    optimizedFallbacks: false,
    options: {
      variants: [
        { src: ['./src/assets/fonts/BarlowCondensed-Regular.otf'], weight: '400' },
        { src: ['./src/assets/fonts/BarlowCondensed-Bold.otf'], weight: '700' },
      ],
    },
  }],
});
