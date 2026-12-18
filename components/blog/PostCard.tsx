"use client";

import Link from "next/link";
import { FiArrowRight, FiShare2 } from "react-icons/fi";

import SitePicture from "../common/SitePicture";
import type { BlogWords } from "../../src/web/blog";

import PostMeta from "./PostMeta";
import type { PostItem } from "./post-filter";

type Props = {
  post: PostItem;
  /** Marked when the address points at it (`/blog#its-name`). */
  highlighted: boolean;
  words: BlogWords | null;
  onShare: (event: React.MouseEvent, id: string) => void;
};

/** #205: one post in the blog page's grid, moved out of BlogsList. */
export default function PostCard({ post: blog, highlighted, words, onShare }: Props) {
  return (
    <Link
      id={blog.id}
      href={`/blog/${blog.id}`}
      className={`group relative flex flex-col bg-white rounded-3xl border transition-all duration-300 cursor-pointer overflow-hidden scroll-mt-32 ${
        highlighted
          ? "border-primary/50 shadow-2xl ring-2 ring-primary/30"
          : "border-gray-200/80 hover:border-gray-300 shadow-xs hover:shadow-xl"
      }`}
    >
      {/* Image Container */}
      {blog.image && (
        <div className="relative h-56 sm:h-60 w-full overflow-hidden bg-gray-100 shrink-0">
          <SitePicture picture={blog.image}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* Category Overlay Tag */}
          {blog.category && (
            <div className="absolute bottom-3.5 left-3.5 z-10">
              <span className="px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-white text-[11px] font-semibold tracking-wide uppercase border border-white/20">
                {blog.category}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Card Content */}
      <div className="p-6 sm:p-7 flex flex-col justify-between flex-grow">
        <div>
          {/* Meta: Date & Read Time */}
          <PostMeta post={blog} className="mb-3" />

          {/* Title */}
          <h3 className="font-bold text-lg sm:text-xl text-gray-900 tracking-tight leading-snug mb-3 group-hover:text-primary transition-colors line-clamp-2">
            {blog.title}
          </h3>

          {/* Excerpt */}
          <p className="text-gray-600 text-xs sm:text-sm font-normal leading-relaxed mb-6 line-clamp-3">
            {blog.excerpt}
          </p>
        </div>

        {/* Card Footer: Author & Share/Read Actions */}
        <div className="pt-4 border-t border-gray-100 flex items-center justify-between mt-auto gap-2">
          {blog.author?.name ? (
            <div className="flex items-center gap-2.5 min-w-0">
              {blog.author?.avatar && (
                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-gray-200 shrink-0">
                  <SitePicture picture={blog.author?.avatar}
                    fill
                    className="object-cover"
                  />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-900 leading-tight truncate">
                  {blog.author.name}
                </p>
                {blog.author.role && (
                  <p className="text-[10px] text-gray-400 font-normal leading-tight mt-0.5 truncate">
                    {blog.author.role}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => onShare(e, blog.id)}
              title={words?.copyLink}
              aria-label={words?.shareArticle}
              className="p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
            >
              <FiShare2 className="w-4 h-4" />
            </button>
            <span className="inline-flex items-center gap-1 text-primary text-xs font-bold group-hover:translate-x-1 transition-transform whitespace-nowrap">
              <span>{words?.readArticle}</span>
              <FiArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
