// Everything /blog/ lists: the blog posts and the sketches' build notes (labNotes, docs/plans/active/lab-notes.md),
// newest first, each with its thumbnail. A post's thumbnail is its body's first image (like its og:image); a note's
// is the sketch's poster. Nothing is stored for it in the frontmatter.
import { getImage } from 'astro:assets';
import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { dirname, posix, relative, resolve } from 'node:path';
import { firstImagePath } from './blog.ts';
import { resolveMedia } from './media.ts';

export type Thumb = { src: string; width: number; height: number };
export type BlogEntry = { href: string; title: string; date: Date; thumb?: Thumb; lab?: { tags: string[] } };

// The images next to each post in .content/blog/<id>/ (docs/spec/content-model.md); the Markdown refers to them
// relative to the .md file.
const articleImages = import.meta.glob<{ default: ImageMetadata }>('/.content/blog/**/*.{png,jpg,jpeg,gif,webp}', { eager: true });

// The post's first image, resized to `width` (or smaller if the image is). undefined when it has none.
export const postImage = async (post: { body?: string; filePath?: string }, width: number, format: 'jpg' | 'webp' = 'jpg') => {
  const rel = firstImagePath(post.body ?? '');
  if (!rel || !post.filePath) return undefined;
  const key = `/${relative(process.cwd(), resolve(dirname(post.filePath), rel))
    .split(/[\\/]/)
    .join(posix.sep)}`;
  const source = articleImages[key]?.default;
  if (!source) return undefined;
  const image = await getImage({ src: source, width: Math.min(source.width, width), format });
  return { src: image.src, width: Number(image.attributes.width), height: Number(image.attributes.height) };
};

// The published posts and the notes, for counting pages without building thumbnails.
export const blogSources = async (): Promise<{ posts: CollectionEntry<'blog'>[]; notes: CollectionEntry<'labNotes'>[] }> => ({
  posts: await getCollection('blog', ({ data }) => !data.draft),
  notes: await getCollection('labNotes'),
});

export const blogEntries = async (): Promise<BlogEntry[]> => {
  const { posts, notes } = await blogSources();
  const sketches = new Map((await getCollection('lab', ({ data }) => !data.draft)).map((s) => [s.id, s]));
  const fromPosts = await Promise.all(
    posts.map(async (p) => ({ href: `/blog/${p.id}/`, title: p.data.title, date: p.data.date, thumb: await postImage(p, 192, 'webp') })),
  );
  // A note without its sketch stops the build on its own page (src/pages/blog/[...slug].astro); here it is skipped.
  const fromNotes = notes.flatMap((n) => {
    const sketch = sketches.get(n.id);
    if (!sketch) return [];
    const poster = resolveMedia(sketch.data.poster);
    return [
      {
        href: `/blog/${n.id}/`,
        title: sketch.data.title,
        date: sketch.data.date,
        thumb: { src: poster.url, width: poster.width, height: poster.height },
        lab: { tags: sketch.data.tags },
      },
    ];
  });
  return [...fromPosts, ...fromNotes].sort((a, b) => b.date.getTime() - a.date.getTime());
};
