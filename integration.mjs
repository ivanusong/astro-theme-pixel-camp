import { fileURLToPath } from 'node:url';
import { fontProviders } from 'astro/config';
import mdx from '@astrojs/mdx';

const source = new URL('./src/', import.meta.url);
const routes = ['index', 'posts/index', 'posts/[...id]', 'album/index', 'album/[slug]'];

export default function pixelCamp() {
  return [mdx(), {
    name: 'astro-theme-pixel-camp',
    hooks: {
      'astro:config:setup'({ config, injectRoute, updateConfig }) {
        // The starter already exposes the same files through Astro's file router.
        if (config.srcDir.href !== source.href) {
          for (const route of routes) {
            injectRoute({
              pattern: '/' + route.replace(/index$/, ''),
              entrypoint: fileURLToPath(new URL(`pages/${route}.astro`, source)),
            });
          }
        }
        updateConfig({
          vite: {
            resolve: { alias: {
              'virtual:pixel-camp/site': fileURLToPath(new URL('site.config.ts', config.srcDir)),
            } },
            ssr: { noExternal: ['astro-theme-pixel-camp'] },
          },
          fonts: [{
            name: 'Barlow Condensed',
            cssVariable: '--font-barlow-condensed',
            provider: fontProviders.local(),
            display: 'swap',
            fallbacks: [],
            optimizedFallbacks: false,
            options: {
              variants: [
                { src: [new URL('assets/fonts/BarlowCondensed-Regular.otf', source)], weight: '400' },
                { src: [new URL('assets/fonts/BarlowCondensed-Bold.otf', source)], weight: '700' },
              ],
            },
          }],
        });
      },
    },
  }];
}
