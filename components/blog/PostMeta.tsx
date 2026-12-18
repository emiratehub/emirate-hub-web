import { FiCalendar, FiClock } from "react-icons/fi";

import { formatDate } from "../../src/web/shape";

import type { PostItem } from "./post-filter";

/** #205: a post's date and reading time, with a dot between them when both are there. */
export default function PostMeta({ post, className = "" }: { post: Pick<PostItem, "date" | "readTime">; className?: string }) {
  return (
    <div className={`flex items-center gap-3 text-xs text-gray-500 font-medium ${className}`}>
      {post.date && (
        <span className="flex items-center gap-1.5">
          <FiCalendar className="w-3.5 h-3.5 text-primary" />
          {formatDate(post.date)}
        </span>
      )}
      {post.date && post.readTime && <span className="w-1 h-1 rounded-full bg-gray-300" />}
      {post.readTime && (
        <span className="flex items-center gap-1.5">
          <FiClock className="w-3.5 h-3.5 text-primary" />
          {post.readTime}
        </span>
      )}
    </div>
  );
}
