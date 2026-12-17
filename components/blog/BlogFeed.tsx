"use client";

import { useState } from "react";
import BlogHero from "@/components/blog/BlogHero";
import BlogsList from "@/components/blog/BlogsList";
import { BlogHeroData } from "@/types/blog/blogHero";
import { BlogsPageData } from "@/types/blog/blog";
import type { BlogWords } from "@/src/web/blog";

interface BlogFeedProps {
  heroData: BlogHeroData | null;
  blogsData: BlogsPageData;
  words: BlogWords | null;
}

export default function BlogFeed({ heroData, blogsData, words }: BlogFeedProps) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const showHero = Boolean(heroData && heroData.active !== false);

  return (
    <>
      {showHero && <BlogHero data={heroData} />}
      {blogsData.active !== false && (
        <BlogsList
          data={blogsData}
          words={words}
          hasHero={showHero}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />
      )}
    </>
  );
}
