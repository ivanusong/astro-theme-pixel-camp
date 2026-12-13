import type { ImageMetadata, MarkdownInstance } from 'astro';

type WorkNote = MarkdownInstance<{ title?: string; order?: number; date?: string | Date; draft?: boolean }>;
const notes = import.meta.glob<WorkNote>('/src/content/album/*/*.md', { eager: true });
const pictures = import.meta.glob<ImageMetadata>('/src/content/album/*/*.{webp,png,jpg,jpeg,avif}', {
  eager: true, import: 'default',
});
const natural = new Intl.Collator('en', { numeric: true });

const notesByFolder = new Map<string, WorkNote>();
for (const [path, note] of Object.entries(notes)) {
  const folder = path.split('/').at(-2)!;
  if (notesByFolder.has(folder)) throw new Error(`src/content/album/${folder} contains multiple Markdown files. Keep one per album.`);
  notesByFolder.set(folder, note);
}

export interface AlbumImage {
  src: ImageMetadata;
  alt: string;
  widths: number[];
}

export function getAlbum() {
  const groups = new Map<string, AlbumImage[]>();
  for (const path of Object.keys(pictures).sort(natural.compare)) {
    const folder = path.split('/').at(-2)!;
    const src = pictures[path];
    const widths = [...new Set([0.4, 0.65, 1].map(scale => Math.max(1, Math.round(src.width * scale))))];
    const images = groups.get(folder) ?? [];
    images.push({ src, widths, alt: path.split('/').at(-1)!.replace(/\.[^.]+$/, '') });
    groups.set(folder, images);
  }
  return [...groups].map(([slug, images]) => {
    const note = notesByFolder.get(slug);
    const { title, order, date, draft } = note?.frontmatter ?? {};
    const timestamp = date ? new Date(date).getTime() : 0;
    return {
      slug, images, title: title || slug, Content: note?.Content,
      order: order ?? Infinity, date: Number.isFinite(timestamp) ? timestamp : 0,
      wide: images[0].src.width / images[0].src.height >= 1.5,
      draft: Boolean(draft),
    };
  }).filter((work) => import.meta.env.DEV || !work.draft)
    .sort((a, b) => a.order - b.order || b.date - a.date || natural.compare(a.slug, b.slug));
}

export type AlbumWork = ReturnType<typeof getAlbum>[number];
export const padIndex = (value: number) => String(value).padStart(2, '0');
