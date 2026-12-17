"use client";

import type { BlogWords } from "@/src/web/blog";
import { useState } from "react";
import { FiCheck, FiCheckCircle, FiShare2 } from "react-icons/fi";
import { FaLinkedinIn, FaXTwitter } from "react-icons/fa6";

interface BlogShareProps {
  title: string;
  variant: "header" | "button" | "card";
  /** REQ-066: the sharing words, from the Blog page settings. */
  words: BlogWords | null;
}

export default function BlogShare({ title, variant, words }: BlogShareProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = () => (typeof window !== "undefined" ? window.location.href : "");

  const handleCopyLink = () => {
    const url = shareUrl();
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareTwitter = () => {
    const url = shareUrl();
    if (!url) return;
    const text = encodeURIComponent(`${title} - Emirate Hub Dubai`);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(url)}`, "_blank", "noopener,noreferrer");
  };

  const handleShareLinkedIn = () => {
    const url = shareUrl();
    if (!url) return;
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, "_blank", "noopener,noreferrer");
  };

  if (variant === "button") {
    return (
      <>
        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary/10 hover:bg-primary/15 text-primary text-xs sm:text-sm font-semibold transition-all cursor-pointer"
        >
          {copied ? (
            <>
              <FiCheck className="w-4 h-4 text-green-600" />
              <span>{words?.linkCopied}</span>
            </>
          ) : (
            <>
              <FiShare2 className="w-4 h-4" />
              <span>{words?.shareArticle}</span>
            </>
          )}
        </button>

        {copied && (
          <div className="fixed bottom-6 right-6 z-50 bg-gray-950 text-white text-xs px-4 py-3 rounded-full shadow-2xl flex items-center gap-2.5 border border-white/10 animate-fade-in">
            <FiCheckCircle className="text-primary w-4 h-4" />
            <span className="font-medium">{words?.copiedNotice}</span>
          </div>
        )}
      </>
    );
  }

  if (variant === "card") {
    return (
      <div className="p-5 rounded-3xl bg-white border border-gray-200/80 shadow-xs flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-700">{words?.shareThis}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShareLinkedIn}
            title={words?.shareLinkedIn}
            aria-label={words?.shareLinkedIn}
            className="p-2 rounded-full bg-gray-100 hover:bg-[#0077B5] hover:text-white text-gray-600 transition-colors cursor-pointer"
          >
            <FaLinkedinIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleShareTwitter}
            title={words?.shareX}
            aria-label={words?.shareX}
            className="p-2 rounded-full bg-gray-100 hover:bg-black hover:text-white text-gray-600 transition-colors cursor-pointer"
          >
            <FaXTwitter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            title={words?.copyLink}
            aria-label={words?.copyLink}
            className="p-2 rounded-full bg-gray-100 hover:bg-primary hover:text-white text-gray-600 transition-colors cursor-pointer"
          >
            {copied ? <FiCheck className="w-3.5 h-3.5 text-green-600" /> : <FiShare2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 pl-2 border-l border-white/15">
      <button
        type="button"
        onClick={handleCopyLink}
        title={words?.copyLink}
        aria-label={words?.copyLink}
        className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
      >
        {copied ? <FiCheck className="w-3.5 h-3.5 text-green-400" /> : <FiShare2 className="w-3.5 h-3.5" />}
      </button>
      <button
        type="button"
        onClick={handleShareLinkedIn}
        title={words?.shareLinkedIn}
        aria-label={words?.shareLinkedIn}
        className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
      >
        <FaLinkedinIn className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={handleShareTwitter}
        title={words?.shareX}
        aria-label={words?.shareX}
        className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
      >
        <FaXTwitter className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
