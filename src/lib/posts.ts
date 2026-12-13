import { getCollection } from 'astro:content';

// Collection order varies by platform.
export async function getPosts() {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

// Use UTC so a date stays the same across build time zones.
export function formatLogDate(date: Date) {
  return date.toISOString().slice(0, 10).replaceAll('-', '.');
}
