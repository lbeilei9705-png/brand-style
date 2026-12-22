export const toast = {
  add(opts: { title?: string; description?: string; type?: string }) {
    if (typeof window !== 'undefined') {
      console.info(`[BrandStyle Toast] ${opts.type || 'info'}: ${opts.title || opts.description || ''}`);
    }
  },
};
