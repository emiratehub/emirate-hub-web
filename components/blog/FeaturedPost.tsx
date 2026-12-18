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

/** #205: the first, large post on the blog page, moved out of BlogsList. */
export default function FeaturedPost({ post: featuredBlog, highlighted, words, onShare }: Props) {
  const featuredImage = featuredBlog.image;
  const featuredAvatar = featuredBlog.author?.avatar;
  return (
    <div className="mb-10 sm:mb-14">
      <Link
        id={featuredBlog.id}
        href={`/blog/${featuredBlog.id}`}
        className={`group relative bg-white rounded-3xl sm:rounded-[2rem] border transition-all duration-500 overflow-hidden cursor-pointer grid grid-cols-1 lg:grid-cols-12 items-center scroll-mt-32 ${
          highlighted
            ? "border-primary/50 shadow-2xl ring-2 ring-primary/30"
            : "border-gray-200/80 hover:border-gray-300 shadow-sm hover:shadow-2xl"
        }`}
      >
        {/* Featured Image */}
        {featuredImage && (
          <div className="relative h-64 sm:h-80 md:h-96 lg:h-full min-h-[320px] lg:min-h-[440px] lg:col-span-7 overflow-hidden bg-gray-100">
            <SitePicture picture={featuredImage}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            {/* Category Pill on Image */}
            {featuredBlog.category && (
              <div className="absolute top-5 left-5 z-10">
                <span className="px-3.5 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-white text-xs font-semibold tracking-wider uppercase border border-white/20">
                  {featuredBlog.category}
                </span>
              </div>
            )}

            {/* Featured Badge */}
            <div className="absolute bottom-5 left-5 z-10">
              <span className="px-3 py-1 rounded-full bg-primary text-white text-[11px] font-bold tracking-widest uppercase shadow-md">
                {words?.featured}
              </span>
            </div>
          </div>
        )}

        {/* Featured Body */}
        <div
          className={`p-7 sm:p-9 lg:p-12 ${
            featuredImage ? "lg:col-span-5" : "lg:col-span-12"
          } flex flex-col justify-between h-full`}
        >
          <div>
            {/* Meta: Date & Read Time */}
            <PostMeta post={featuredBlog} className="mb-4" />

            {/* Title */}
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight leading-tight mb-4 group-hover:text-primary transition-colors">
              {featuredBlog.title}
            </h2>

            {/* Excerpt */}
            <p className="text-gray-600 text-sm sm:text-base leading-relaxed font-normal line-clamp-3 sm:line-clamp-4 mb-6">
              {featuredBlog.excerpt}
            </p>
          </div>

          {/* Footer: Author & Read CTA */}
          <div className="pt-5 sm:pt-6 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
            {featuredBlog.author?.name && (
              <div className="flex items-center justify-between gap-3 min-w-0">
                <div className="flex items-center gap-3 min-w-0">
                  {featuredAvatar && (
                    <div className="relative w-10 h-10 rounded-full overflow-hidden border border-gray-200 shrink-0">
                      <SitePicture picture={featuredAvatar}
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-gray-900 leading-tight truncate">
                      {featuredBlog.author.name}
                    </p>
                    {featuredBlog.author.role && (
                      <p className="text-[11px] text-gray-400 font-normal leading-tight mt-0.5 truncate">
                        {featuredBlog.author.role}
                      </p>
                    )}
                  </div>
                </div>

                {/* Share Button (mobile only - aligned right of author) */}
                <button
                  type="button"
                  onClick={(e) => onShare(e, featuredBlog.id)}
                  title={words?.copyLink}
                  aria-label={words?.shareArticle}
                  className="sm:hidden p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-800 transition-colors cursor-pointer shrink-0"
                >
                  <FiShare2 className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2.5 sm:shrink-0">
              {/* Share Button (desktop / sm+) */}
              <button
                type="button"
                onClick={(e) => onShare(e, featuredBlog.id)}
                title={words?.copyLink}
                aria-label={words?.shareArticle}
                className="hidden sm:flex p-2.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-800 transition-colors cursor-pointer shrink-0"
              >
                <FiShare2 className="w-4 h-4" />
              </button>

              <span className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-2.5 rounded-full bg-primary/10 text-primary text-xs sm:text-sm font-bold sm:whitespace-nowrap shrink-0 group-hover:bg-primary group-hover:text-white transition-all shadow-xs sm:shadow-none">
                {/* Q56: wraps on a phone instead of overflowing, and sets its own direction. */}
                <span dir="auto" className="min-w-0 text-center [overflow-wrap:anywhere]">{words?.readArticle}</span>
                <FiArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
