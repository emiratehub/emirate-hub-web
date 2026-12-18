import SitePicture from "@/components/common/SitePicture";
import type { SiteText } from "@/payload-types";
import type { BlogWords } from "@/src/web/blog";
import Link from "next/link";
import { FaLinkedinIn } from "react-icons/fa";
import {
  FiArrowLeft,
  FiArrowRight,
  FiArrowUpRight,
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiChevronRight,
  FiClock,
  FiList,
} from "react-icons/fi";
import BlogShare from "@/components/blog/BlogShare";
import { RichTextBody, richTextHeadings, type RichTextData } from "@/src/web/rich-text";
import { formatDate } from "@/src/web/shape";
import { BlogItem } from "@/types/blog/blog";
import { enquiryHref } from "@/src/web/enquiry";

interface BlogDetailProps {
  blog: BlogItem;
  content?: RichTextData | null;
  relatedBlogs: BlogItem[];
  /** REQ-066: the words on every post (Blog page settings) and the page path (Site text). */
  words: BlogWords | null;
  path: SiteText["screenReader"] | null;
  /** REQ-082: the name of the author's LinkedIn link, from Site text. */
  linkedInLabel?: string;
}

export default function BlogDetail({ blog, content, relatedBlogs, words, path, linkedInLabel = "" }: BlogDetailProps) {
  const headings = richTextHeadings(content);
  const mainImage = blog.image;
  const authorAvatar = blog.author?.avatar;

  return (
    <div className="bg-(--brand-warmBackground)/60 min-h-screen">
      {/* Top Header Hero */}
      <section className="relative w-full overflow-hidden bg-(--brand-darkBackground) text-white pt-28 sm:pt-36 pb-14 sm:pb-20">
        {/* Ambient Glows */}
        <div className="absolute top-0 right-1/4 -mt-20 w-80 h-80 bg-primary/15 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-20 w-80 h-80 bg-red-600/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="site-container relative z-10 max-w-5xl mx-auto">
          {/* Breadcrumb Navigation */}
          <nav
            aria-label={path?.breadcrumb}
            className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-gray-300 mb-6"
          >
            <Link href="/" className="hover:text-white transition-colors">
              {path?.home}
            </Link>
            <FiChevronRight className="w-3.5 h-3.5 text-gray-500" />
            <Link href="/blog" className="hover:text-white transition-colors">
              {path?.blog}
            </Link>
            {blog.category && (
              <>
                <FiChevronRight className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-primary-on-dark font-medium">{blog.category}</span>
              </>
            )}
          </nav>

          {/* Category Tag */}
          {blog.category && (
            <div className="mb-4">
              <span className="inline-block px-3.5 py-1 rounded-full bg-primary/20 border border-primary/30 text-primary-on-dark text-xs font-bold uppercase tracking-widest">
                {blog.category}
              </span>
            </div>
          )}

          {/* Article Title */}
          <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-[46px] font-extrabold text-white tracking-tight leading-[1.18] mb-5">
            {blog.title}
          </h1>

          {/* Subtitle / Excerpt */}
          {blog.excerpt && (
            <p className="text-gray-300 text-base sm:text-lg md:text-xl font-light leading-relaxed mb-8 max-w-4xl">
              {blog.excerpt}
            </p>
          )}

          {/* Author & Meta Bar */}
          <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            {/* Author details */}
            {blog.author?.name && (
              <div className="flex items-center gap-3">
                {authorAvatar && (
                  <div className="relative w-11 h-11 rounded-full overflow-hidden border border-white/20 shrink-0">
                    <SitePicture picture={authorAvatar}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
                <div>
                  <p className="text-sm font-bold text-white leading-tight">
                    {blog.author.name}
                  </p>
                  {blog.author.role && (
                    <p className="text-xs text-gray-400 font-light mt-0.5">
                      {blog.author.role}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Date, ReadTime & Share */}
            <div className="flex items-center gap-4 sm:gap-6 text-xs text-gray-300">
              {blog.date && (
                <div className="flex items-center gap-1.5">
                  <FiCalendar className="w-4 h-4 text-primary" />
                  <span>{formatDate(blog.date)}</span>
                </div>
              )}
              {blog.readTime && (
                <div className="flex items-center gap-1.5">
                  <FiClock className="w-4 h-4 text-primary" />
                  <span>{blog.readTime}</span>
                </div>
              )}

              <BlogShare variant="header" title={blog.title} words={words} />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="site-container py-10 sm:py-16 max-w-6xl mx-auto">
        {/* Large Featured Image */}
        {mainImage && (
          <div className="relative w-full aspect-video sm:aspect-21/9 rounded-2xl sm:rounded-xl overflow-hidden shadow-xl mb-12 sm:mb-16 border border-gray-200/80 bg-gray-100">
            <SitePicture picture={mainImage}
              fill
              priority
              sizes="(max-width: 1280px) 100vw, 1200px"
              className="object-cover"
            />
          </div>
        )}

        {/* 2-Column Grid Layout: Main Article + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Main Article Content (8 Columns) */}
          <article className="lg:col-span-8 space-y-10">
            {/* Summary Quote Box - Only if present */}
            {blog.summaryQuote && (
              <div className="relative p-6 sm:p-8 rounded-3xl bg-white border border-gray-200/80 shadow-xs">
                <div className="absolute top-6 left-6 text-primary/20 text-6xl font-serif select-none leading-none -translate-x-2 -translate-y-3">
                  “
                </div>
                <blockquote className="relative z-10 text-gray-800 text-lg sm:text-xl font-serif italic leading-relaxed pl-6 border-l-4 border-primary">
                  {blog.summaryQuote}
                </blockquote>
              </div>
            )}

            {/* Key Takeaways Box - Only if present */}
            {blog.keyTakeaways && blog.keyTakeaways.length > 0 && (
              <div className="p-6 sm:p-8 rounded-3xl bg-linear-to-br from-white to-gray-50 border border-gray-200/90 shadow-xs">
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                  <h2 className="text-xs font-bold uppercase tracking-widest text-primary">
                    {words?.takeaways}
                  </h2>
                </div>
                <ul className="space-y-3.5">
                  {blog.keyTakeaways.map((takeaway, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3.5 text-sm sm:text-base text-gray-800 leading-relaxed font-normal"
                    >
                      <FiCheckCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <span>{takeaway}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Rich Text Body */}
            {content && (
              <div className="pt-2">
                <RichTextBody data={content} />
              </div>
            )}

            {/* Topic Tags - Only if present */}
            {blog.tags && blog.tags.length > 0 && (
              <div className="pt-8 border-t border-gray-200">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                  {words?.topicsHeading}
                </p>
                <div className="flex flex-wrap gap-2">
                  {blog.tags.map((tag, tIdx) => (
                    <span
                      key={tIdx}
                      className="text-xs sm:text-sm px-4 py-1.5 rounded-full bg-white border border-gray-200 text-gray-700 font-medium shadow-xs"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Author Bio Box */}
            {blog.author?.name && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-gray-200 shadow-xs flex flex-col sm:flex-row items-center sm:items-start gap-5">
                {authorAvatar && (
                  <div className="relative w-16 h-16 rounded-2xl overflow-hidden border border-gray-200 shrink-0 shadow-xs">
                    <SitePicture picture={authorAvatar}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="text-center sm:text-left">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    {words?.aboutAuthor}
                  </span>
                  <h3 className="text-lg font-bold text-gray-900 mt-0.5">
                    {blog.author.name}
                  </h3>
                  {blog.author.role && (
                    <p className="text-xs text-gray-500 font-normal mb-2">
                      {blog.author.role}
                    </p>
                  )}
                  {blog.author.bio && (
                    <p data-testid="author-bio" className="text-sm text-gray-600 leading-relaxed mt-2">
                      {blog.author.bio}
                    </p>
                  )}
                  {blog.author.linkedIn && (
                    <a
                      href={blog.author.linkedIn}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${blog.author.name}: ${linkedInLabel}`}
                      className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold text-primary hover:underline"
                    >
                      <FaLinkedinIn className="w-3.5 h-3.5" />
                      <span>{linkedInLabel}</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Navigation back to blogs */}
            <div className="pt-6 flex items-center justify-between">
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-gray-100 text-gray-800 border border-gray-200 text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer"
              >
                <FiArrowLeft className="w-4 h-4" />
                <span>{words?.backLink}</span>
              </Link>

              <BlogShare variant="button" title={blog.title} words={words} />
            </div>
          </article>

          {/* Sticky Sidebar (4 Columns) */}
          <aside className="lg:col-span-4 space-y-8 sticky top-28">
            {/* Direct Consultation Card */}
            <div className="p-6 sm:p-7 rounded-3xl bg-(--brand-darkBackground) text-white border border-white/10 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-2xl pointer-events-none" />

              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-primary-on-dark mb-2">
                {words?.helpBadge}
              </span>
              <h3 className="text-xl font-bold text-white tracking-tight leading-snug mb-3">
                {words?.helpTitle}
              </h3>
              <p className="text-xs sm:text-sm text-gray-300 font-light leading-relaxed mb-6">
                {words?.helpText}
              </p>

              <ul className="space-y-2 mb-6 text-xs text-gray-300 font-light">
                <li className="flex items-center gap-2">
                  <FiCheck className="w-4 h-4 text-primary shrink-0" />
                  <span>{words?.helpPoint1}</span>
                </li>
                <li className="flex items-center gap-2">
                  <FiCheck className="w-4 h-4 text-primary shrink-0" />
                  <span>{words?.helpPoint2}</span>
                </li>
                <li className="flex items-center gap-2">
                  <FiCheck className="w-4 h-4 text-primary shrink-0" />
                  <span>{words?.helpPoint3}</span>
                </li>
              </ul>

              <Link
                href={enquiryHref()}
                className="w-full py-3 rounded-full bg-primary hover:bg-[color-mix(in_srgb,_var(--brand-primary)_88%,_black)] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{words?.helpButton}</span>
                <FiArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Table of Contents - Only if headings exist in content */}
            {headings.length > 0 && (
              <div className="p-6 rounded-3xl bg-white border border-gray-200/80 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400 mb-4">
                  <FiList className="w-4 h-4 text-primary" />
                  <span>{words?.contents}</span>
                </div>
                <nav className="space-y-2.5">
                  {headings.map((heading, idx) => (
                    <a
                      key={heading.id}
                      href={`#${heading.id}`}
                      className="block text-left text-xs sm:text-sm text-gray-600 hover:text-primary transition-colors leading-snug font-medium"
                    >
                      {idx + 1}. {heading.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}

            {/* Quick Share Card */}
            <BlogShare variant="card" title={blog.title} words={words} />
          </aside>
        </div>

        {/* Related Articles Section - Only if related articles exist */}
        {relatedBlogs.length > 0 && (
          <section className="mt-20 sm:mt-28 pt-12 border-t border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-10 gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-primary">
                  {words?.moreBadge}
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight mt-1">
                  {words?.moreHeading}
                </h3>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-primary hover:underline"
              >
                <span>{words?.allArticles}</span>
                <FiArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {relatedBlogs.map((item) => {
                const relatedImage = item.image;

                return (
                  <Link
                    key={item.id}
                    href={`/blog/${item.id}`}
                    className="group flex flex-col bg-white rounded-3xl border border-gray-200/80 hover:border-gray-300 shadow-xs hover:shadow-xl transition-all duration-300 overflow-hidden"
                  >
                    {relatedImage && (
                      <div className="relative h-48 w-full overflow-hidden bg-gray-100">
                        <SitePicture picture={relatedImage}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {item.category && (
                          <div className="absolute bottom-3 left-3">
                            <span className="px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-white text-[10px] font-semibold uppercase">
                              {item.category}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="p-6 flex flex-col justify-between grow">
                      <div>
                        <div className="flex items-center gap-3 text-xs text-gray-400 font-medium mb-2.5">
                          {item.date && <span>{formatDate(item.date)}</span>}
                          {item.date && item.readTime && <span>•</span>}
                          {item.readTime && <span>{item.readTime}</span>}
                        </div>

                        <h4 className="font-bold text-base sm:text-lg text-gray-900 leading-snug group-hover:text-primary transition-colors line-clamp-2 mb-2">
                          {item.title}
                        </h4>
                        <p className="text-gray-500 text-xs sm:text-sm font-normal line-clamp-2 leading-relaxed">
                          {item.excerpt}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-gray-100 flex items-center justify-between mt-5">
                        {item.author?.name && (
                          <span className="text-xs font-semibold text-gray-700">
                            {item.author.name}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-primary text-xs font-bold group-hover:translate-x-1 transition-transform ml-auto">
                          <span>{words?.readArticle}</span>
                          <FiArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
