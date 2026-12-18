import type { BlogsPageData } from "../../types/blog/blog";

export type PostItem = BlogsPageData["blogs"][number];

/** #205: the posts shown for a topic ("all" for every one) and a search, moved out of BlogsList unchanged. */
export const filterPosts = (posts: PostItem[], category: string, searchQuery: string): PostItem[] => {
  let list = posts;
  if (category && category !== "all") list = list.filter((post) => post.category === category);
  const q = searchQuery.trim() ? searchQuery.toLowerCase() : "";
  if (q)
    list = list.filter(
      (post) => post.title.toLowerCase().includes(q) || post.excerpt.toLowerCase().includes(q) || post.tags?.some((tag) => tag.toLowerCase().includes(q)),
    );
  return list;
};

/** The large first post: when showing every topic with no search, the one marked featured, or else the first. */
export const featuredOf = (posts: PostItem[], category: string, searchQuery: string): PostItem | null =>
  category === "all" && !searchQuery.trim() ? posts.find((post) => post.featured) || posts[0] || null : null;
