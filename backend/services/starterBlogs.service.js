/* Adds the first articles to the blog, once. Anything edited or deleted afterwards stays that way. */
import mongoose from "mongoose";
import Blog from "../models/Blog.js";
import { STARTER_BLOGS } from "../content/starterBlogs.js";

const MARKER = "starter-blogs-v1";

const wordCount = (html) => html.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;

export async function addStarterBlogs() {
  const markers = mongoose.connection.collection("seedmarkers");
  if (await markers.findOne({ _id: MARKER })) return 0;

  const start = Date.now();
  let added = 0;
  for (const [index, post] of STARTER_BLOGS.entries()) {
    const content = post.content.trim();
    const result = await Blog.updateOne(
      { slug: post.slug },
      {
        $setOnInsert: {
          ...post,
          content,
          metaDescription: post.excerpt.slice(0, 170),
          keywords: [post.focusKeyword, ...post.tags],
          featuredImage: { url: `/blog-covers/${post.slug}.svg`, alt: post.title, width: 1200, height: 630 },
          author: { name: "ShortlistSetu Editorial Team", userId: null },
          status: "published",
          readingTime: Math.max(1, Math.ceil(wordCount(content) / 220)),
          publishedAt: new Date(start - index * 60_000) // listed in the order written here
        }
      },
      { upsert: true, runValidators: true }
    );
    added += result.upsertedCount;
  }

  await markers.updateOne({ _id: MARKER }, { $set: { addedAt: new Date() } }, { upsert: true });
  return added;
}
