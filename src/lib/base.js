// Astro may omit the trailing slash when a deployment specifies a base path.
export const home = import.meta.env.BASE_URL.replace(/\/?$/, '/');
