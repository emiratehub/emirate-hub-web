"use client";

import type { BlogWords } from "@/src/web/blog";
import { useEffect, useState, useMemo } from "react";
import { FiFilter, FiBookOpen, FiCheckCircle } from "react-icons/fi";
import { BlogsPageData } from "@/types/blog/blog";

import FeaturedPost from "./FeaturedPost";
import PostCard from "./PostCard";
import { featuredOf, filterPosts } from "./post-filter";

interface BlogsListProps {
  data?: BlogsPageData | null;
  hasHero?: boolean;
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
  searchQuery?: string;
  /** REQ-066: the words on the list, from the Blog page settings. */
  words?: BlogWords | null;
}

export default function BlogsList({
  data,
  hasHero = true,
  selectedCategory = "all",
  onSelectCategory,
  searchQuery = "",
  words = null,
}: BlogsListProps) {
  const [internalCategory, setInternalCategory] = useState<string>(selectedCategory);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [highlightedBlogId, setHighlightedBlogId] = useState<string | null>(null);

  // Follow the category chosen by the parent, when it changes
  const [lastSelected, setLastSelected] = useState(selectedCategory);
  if (selectedCategory !== lastSelected) {
    setLastSelected(selectedCategory);
    setInternalCategory(selectedCategory);
  }

  // Filter only active blogs
  const activeBlogs = useMemo(() => {
    if (!data?.blogs) return [];
    return data.blogs.filter((blog) => blog.active);
  }, [data]);

  // #205: filtering lives in ./post-filter.
  const filteredBlogs = useMemo(
    () => filterPosts(activeBlogs, internalCategory, searchQuery),
    [activeBlogs, internalCategory, searchQuery],
  );

  // Handle Hash Deep-Linking & Smooth Scroll from Home Page
  useEffect(() => {
    const handleHash = () => {
      if (typeof window !== "undefined" && window.location.hash) {
        const targetId = window.location.hash.replace("#", "");
        const matchedBlog = activeBlogs.find((b) => b.id === targetId);

        if (matchedBlog) {
          // Ensure category matches if target belongs to a specific category
          if (internalCategory !== "all" && matchedBlog.category !== internalCategory) {
            setInternalCategory("all");
            if (onSelectCategory) onSelectCategory("all");
          }

          setHighlightedBlogId(targetId);

          setTimeout(() => {
            const element = document.getElementById(targetId);
            if (element) {
              const navOffset = 110;
              const elementPosition = element.getBoundingClientRect().top;
              const offsetPosition = elementPosition + window.pageYOffset - navOffset;

              window.scrollTo({
                top: offsetPosition,
                behavior: "smooth",
              });
            }
          }, 250);
        }
      }
    };

    handleHash();
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, [activeBlogs, internalCategory, onSelectCategory]);

  const handleCategoryChange = (categoryId: string) => {
    setInternalCategory(categoryId);
    if (onSelectCategory) {
      onSelectCategory(categoryId);
    }
  };

  const handleShare = (e: React.MouseEvent, blogId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof window !== "undefined") {
      const shareUrl = `${window.location.origin}/blog/${blogId}`;
      navigator.clipboard.writeText(shareUrl);
      setCopiedId(blogId);
      setTimeout(() => setCopiedId(null), 2200);
    }
  };

  if (!data || !data.active) {
    return null;
  }

  const sectionSpacing = hasHero ? "py-16 sm:py-20 md:py-28" : "pt-32 sm:pt-36 pb-20 sm:pb-28";

  if (activeBlogs.length === 0) {
    return (
      <section
        id="blogs-feed"
        className={`${sectionSpacing} bg-(--brand-coolBackground) text-gray-900`}
      >
        <div className="site-container">
          <p className="text-center text-gray-600 text-base sm:text-lg py-12">
            {words?.noPosts}
          </p>
        </div>
      </section>
    );
  }

  const featuredBlog = featuredOf(filteredBlogs, internalCategory, searchQuery);
  const standardBlogs = featuredBlog
    ? filteredBlogs.filter((b) => b.id !== featuredBlog.id)
    : filteredBlogs;

  return (
    <section
      id="blogs-feed"
      className={`${sectionSpacing} bg-(--brand-coolBackground) text-gray-900`}
    >
      <div className="site-container">
        {/* Category Filter Pills - Only rendered if categories exist */}
        {data.categories && data.categories.length > 0 && (
          <div className="mb-12 sm:mb-16">
            <div className="flex items-center justify-start lg:justify-center overflow-x-auto pb-4 gap-2 sm:gap-3 no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {data.categories.map((cat) => {
                const isActive = internalCategory === cat.id;
                const count =
                  cat.id === "all"
                    ? activeBlogs.length
                    : activeBlogs.filter((b) => b.category === cat.id).length;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`group inline-flex shrink-0 max-w-[85vw] items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold tracking-wide transition-all duration-300 border cursor-pointer select-none ${
                      isActive
                        ? "bg-gray-900 text-white border-gray-900 shadow-md shadow-gray-900/10 scale-105"
                        : "bg-white text-gray-600 border-gray-200/80 hover:border-gray-300 hover:text-gray-900 hover:bg-gray-50 shadow-xs"
                    }`}
                  >
                    {/* Q56: a long label wraps inside the chip, and sets its own direction. */}
                    <span dir="auto" className="min-w-0 text-start [overflow-wrap:anywhere]">{cat.label}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full transition-colors ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-gray-100 text-gray-500 group-hover:bg-gray-200"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Search Feedback Banner */}
        {searchQuery.trim() && (
          <div className="mb-8 flex items-center justify-between bg-white px-5 py-3.5 rounded-2xl border border-gray-200/80 shadow-xs">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-600">
              <FiFilter className="w-4 h-4 text-primary" />
              <span>
                {words?.foundBefore} <strong>{filteredBlogs.length}</strong> {filteredBlogs.length === 1 ? words?.foundOne : words?.foundMany} &quot;<strong>{searchQuery}</strong>&quot;
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleCategoryChange("all")}
              className="text-xs text-primary font-semibold hover:underline cursor-pointer"
            >
              {words?.resetFilters}
            </button>
          </div>
        )}

        {/* Empty State */}
        {filteredBlogs.length === 0 && (
          <div className="text-center py-20 px-6 bg-white rounded-3xl border border-gray-200/80 shadow-xs max-w-xl mx-auto">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <FiBookOpen className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">{words?.noMatchTitle}</h3>
            <p className="text-gray-500 text-sm mb-6 leading-relaxed">
              {words?.noMatchText}
            </p>
            <button
              type="button"
              onClick={() => handleCategoryChange("all")}
              className="px-6 py-3 rounded-full bg-primary text-white text-xs font-bold uppercase tracking-wider shadow-sm hover:bg-[color-mix(in_srgb,_var(--brand-primary)_88%,_black)] transition-all cursor-pointer"
            >
              {words?.showAll}
            </button>
          </div>
        )}

        {/* Prominent Editorial Featured Article (Top Card) */}
        {featuredBlog && (
          <FeaturedPost
            post={featuredBlog}
            highlighted={highlightedBlogId === featuredBlog.id}
            words={words}
            onShare={handleShare}
          />
        )}

        {/* Standard Blog Articles Grid */}
        {standardBlogs.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 sm:gap-8 items-stretch">
            {standardBlogs.map((blog) => (
                <PostCard
                  key={blog.id}
                  post={blog}
                  highlighted={highlightedBlogId === blog.id}
                  words={words}
                  onShare={handleShare}
                />
            ))}
          </div>
        )}

        {/* Copy Toast Alert */}
        {copiedId && (
          <div className="fixed bottom-6 right-6 z-50 bg-gray-950 text-white text-xs px-4 py-3 rounded-full shadow-2xl flex items-center gap-2.5 border border-white/10 animate-fade-in">
            <FiCheckCircle className="text-primary w-4 h-4" />
            <span className="font-medium">{words?.copiedNotice}</span>
          </div>
        )}
      </div>
    </section>
  );
}
