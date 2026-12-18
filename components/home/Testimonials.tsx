"use client";

import SitePicture from "@/components/common/SitePicture";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LuChevronLeft, LuChevronRight, LuStar } from "react-icons/lu";
import { useRouter } from "next/navigation";
import { TestimonialsData, TestimonialItem } from "@/types/home/testimonials";

interface TestimonialsProps {
  data: TestimonialsData;
}

export default function Testimonials({ data: propData }: TestimonialsProps) {
  const router = useRouter();
  const data = propData;

  if (data.active === false) {
    return null;
  }

  const activeTestimonials = (data.testimonials || []).filter(
    (item) => item.active !== false
  );

  if (activeTestimonials.length === 0) {
    return null;
  }

  return <TestimonialsContent data={data} testimonials={activeTestimonials} router={router} />;
}

function TestimonialsContent({
  data,
  testimonials,
  router,
}: {
  data: TestimonialsData;
  testimonials: TestimonialItem[];
  router: ReturnType<typeof useRouter>;
}) {
  const defaultIndex = Math.min(3, Math.max(0, Math.floor(testimonials.length / 2)));
  const [activeIndex, setActiveIndex] = useState<number>(defaultIndex);
  const avatarRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);
  const isProgrammaticScroll = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const scrollDebounceRef = useRef<NodeJS.Timeout | null>(null);

  const safeIndex = activeIndex >= testimonials.length ? 0 : activeIndex;
  const activeTestimonial = testimonials[safeIndex];

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  }, [testimonials.length]);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % testimonials.length);
  }, [testimonials.length]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlePrev, handleNext]);

  // Center the active avatar in the mobile viewport
  const scrollToActiveAvatar = useCallback((smooth: boolean = true) => {
    const container = scrollContainerRef.current;
    const activeEl = avatarRefs.current[safeIndex];
    if (!container || !activeEl) return;
    if (typeof window === "undefined" || window.innerWidth >= 768) return;

    const containerRect = container.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();

    const elementCenter = activeRect.left + activeRect.width / 2;
    const containerCenter = containerRect.left + containerRect.width / 2;
    const diff = elementCenter - containerCenter;

    if (Math.abs(diff) < 2) return;

    const targetScrollLeft = container.scrollLeft + diff;

    isProgrammaticScroll.current = true;
    container.scrollTo({
      left: targetScrollLeft,
      behavior: smooth ? "smooth" : "instant",
    });

    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(() => {
      isProgrammaticScroll.current = false;
    }, 450);
  }, [safeIndex]);

  // Center active item on mount and on active index change
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      // Instant center on mount
      scrollToActiveAvatar(false);

      // Multi-tier fallback frames to guarantee perfect centering after hydration & layout settle
      const raf = requestAnimationFrame(() => {
        scrollToActiveAvatar(false);
      });
      const t1 = setTimeout(() => {
        scrollToActiveAvatar(false);
      }, 50);
      const t2 = setTimeout(() => {
        scrollToActiveAvatar(false);
      }, 200);

      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(t1);
        clearTimeout(t2);
      };
    } else {
      scrollToActiveAvatar(true);
    }
  }, [scrollToActiveAvatar]);

  // Handle window resize or orientation changes
  useEffect(() => {
    const handleResize = () => {
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        scrollToActiveAvatar(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [scrollToActiveAvatar]);

  // Sync active testimonial when user manually swipes/scrolls on mobile
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      if (isProgrammaticScroll.current) return;
      if (typeof window !== "undefined" && window.innerWidth >= 768) return;

      if (scrollDebounceRef.current) clearTimeout(scrollDebounceRef.current);
      scrollDebounceRef.current = setTimeout(() => {
        const containerRect = container.getBoundingClientRect();
        const containerCenter = containerRect.left + containerRect.width / 2;

        let closestIdx = safeIndex;
        let minDistance = Infinity;

        avatarRefs.current.forEach((el, index) => {
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const elCenter = rect.left + rect.width / 2;
          const dist = Math.abs(elCenter - containerCenter);
          if (dist < minDistance) {
            minDistance = dist;
            closestIdx = index;
          }
        });

        if (closestIdx !== safeIndex) {
          setActiveIndex(closestIdx);
        } else if (minDistance > 8) {
          scrollToActiveAvatar(true);
        }
      }, 150);
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      if (scrollDebounceRef.current) clearTimeout(scrollDebounceRef.current);
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      container.removeEventListener("scroll", handleScroll);
    };
  }, [safeIndex, scrollToActiveAvatar]);

  return (
    <section
      className="py-16 md:py-24 lg:py-28 bg-white overflow-hidden select-none"
    >
      {/* Section Header */}
      <div className="site-container px-4 sm:px-6 md:px-8">
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-8 sm:mb-12 md:mb-16">
          <h2
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-gray-900 leading-tight mb-3 sm:mb-4"
          >
            {data.title}
          </h2>
          {data.description && (
            <p
              className="text-gray-500 text-sm sm:text-base md:text-lg font-light leading-relaxed max-w-xl mb-6 px-2"
            >
              {data.description}
            </p>
          )}

          {/* Book Now Pill Button */}
          {data.buttonText && (
            <button
              type="button"
              onClick={() => {
                // #190: like the other enquiry buttons, scroll there ourselves. When the address already ends in
                // the form's own address, the browser treats it as the same address and doesn't move.
                const href = data.buttonHref;
                const target = href.startsWith("/#") ? document.getElementById(href.slice(2)) : null;
                if (!target) return router.push(href);
                router.push(href, { scroll: false });
                target.scrollIntoView({ behavior: "smooth" });
              }}
              className="px-7 sm:px-8 py-2.5 sm:py-3 rounded-full bg-black text-white text-xs sm:text-sm font-semibold tracking-wider hover:bg-primary transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer active:scale-95"
            >
              {data.buttonText}
            </button>
          )}
        </div>
      </div>

      {/* Sinusoidal Wave Track & Floating Avatars */}
      <div
        ref={scrollContainerRef}
        className="w-full overflow-x-auto md:overflow-visible pb-4 sm:pb-6 md:pb-6 pt-4 sm:pt-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] scrollbar-none touch-pan-x"
      >
        <div className="inline-flex md:block min-w-max md:min-w-full px-[50vw] md:px-0">
          <div className="relative w-170 md:w-full min-w-170 md:min-w-full h-52 sm:h-60 md:h-68 lg:h-72 max-w-5xl lg:max-w-6xl mx-auto shrink-0">
            {/* Background Sinusoidal Dotted SVG Path */}
            <svg
              viewBox="0 0 1000 300"
              preserveAspectRatio="none"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {/* Sinusoidal Dotted Curve Line */}
              <path
                d="M 0 120 C 30 105, 45 95, 60 95 C 100 95, 150 220, 200 220 C 260 220, 300 75, 350 75 C 410 75, 450 160, 500 160 C 550 160, 600 70, 650 70 C 710 70, 750 225, 800 225 C 860 225, 900 85, 940 85 C 970 85, 985 110, 1000 130"
                stroke="var(--brand-lines)"
                strokeWidth="2"
                strokeDasharray="4 6"
                fill="none"
              />

              {/* Decorative Intermediate Node Dots */}
              <circle cx="130" cy="160" r="4.5" fill="var(--brand-heading)" />
              <circle cx="275" cy="145" r="4" fill="var(--brand-heading)" />
              <circle cx="425" cy="120" r="4" fill="var(--brand-heading)" />
              <circle cx="575" cy="115" r="4" fill="var(--brand-heading)" />
              <circle cx="725" cy="150" r="4" fill="var(--brand-heading)" />
              <circle cx="870" cy="155" r="4.5" fill="var(--brand-heading)" />
            </svg>

            {/* Positioned Avatars along the Curve */}
            {testimonials.map((item, index) => {
              const isActive = index === safeIndex;

              return (
                // #200: a button, so the avatars (and the strip they scroll in) work from the keyboard.
                <button
                  type="button"
                  key={item.id || index}
                  ref={(el) => {
                    avatarRefs.current[index] = el;
                  }}
                  onClick={() => setActiveIndex(index)}
                  aria-current={isActive ? "true" : undefined}
                  style={{
                    left: `${item.leftPercent ?? 50}%`,
                    top: `${item.topPercent ?? 53}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center cursor-pointer z-10 select-none group rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  {/* Interactive Avatar Container with Smooth Zoom in place */}
                  <motion.span
                    whileHover={{ scale: isActive ? 1.15 : 1.1 }}
                    animate={{
                      scale: isActive ? 1.14 : 0.95,
                    }}
                    transition={{
                      type: "spring",
                      stiffness: 350,
                      damping: 25,
                    }}
                    className={`block relative rounded-full transition-all duration-300 ease-in-out p-0.5 sm:p-1 ${
                      isActive
                        ? "ring-2 ring-primary ring-offset-2 sm:ring-offset-4 ring-offset-white shadow-xl"
                        : "ring-1 ring-gray-200 hover:ring-gray-400 hover:shadow-md opacity-80 hover:opacity-100"
                    }`}
                  >
                    {/* Active Double Red Ring Accent */}
                    {isActive && (
                      <span className="absolute inset-0 rounded-full border border-primary/40 -m-1 sm:-m-1.5 animate-pulse pointer-events-none" />
                    )}

                    <span
                      className={`block relative overflow-hidden rounded-full aspect-square bg-gray-100 ${
                        "w-16 h-16 sm:w-18 sm:h-18 md:w-22 md:h-22 lg:w-26 lg:h-26"
                      }`}
                    >
                      <SitePicture picture={item.image}
                        className={`w-full h-full object-cover transition-transform duration-500 ${
                          isActive ? "scale-105" : "grayscale-15 group-hover:grayscale-0"
                        }`}
                      />
                    </span>
                  </motion.span>

                  {/* Customer Name below the Avatar */}
                  <span
                    className={`block transition-all duration-300 max-w-26.25 sm:max-w-30 md:max-w-32.5 pointer-events-none ${
                      isActive ? "mt-4 sm:mt-4.5 md:mt-5" : "mt-2.5 sm:mt-3"
                    }`}
                  >
                    <span
                      className={`block text-[11px] sm:text-xs md:text-sm font-semibold tracking-tight transition-colors duration-300 truncate ${
                        isActive ? "text-primary font-bold scale-105" : "text-gray-600 group-hover:text-gray-900"
                      }`}
                    >
                      {item.name}
                    </span>
                    <span className="text-[9px] sm:text-[10px] text-gray-400 truncate hidden sm:block">
                      {item.role && item.company
                        ? `${item.role}, ${item.company}`
                        : item.company || item.role || ""}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dynamic Testimonial Display Bar with Navigation Arrows */}
      <div className="site-container px-4 sm:px-6 md:px-8">
        {activeTestimonial && (
          <div className="relative max-w-4xl mx-auto mt-2 sm:mt-3 md:mt-4 flex items-center justify-between gap-3 sm:gap-6 md:gap-8 px-2 sm:px-4">
            {/* Previous Button */}
            <button
              type="button"
              onClick={handlePrev}
              aria-label={data.previousLabel}
              className="w-10 h-10 sm:w-12 sm:h-12 md:w-13 md:h-13 rounded-full border border-gray-200 bg-white text-gray-700 hover:text-white hover:bg-primary hover:border-primary shadow-xs hover:shadow-md flex items-center justify-center shrink-0 transition-all duration-300 ease-in-out cursor-pointer active:scale-90"
            >
              <LuChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* Animated Testimonial Quote & Info */}
            <div className="flex-1 text-center min-h-25 sm:min-h-28.75 flex items-center justify-center px-2">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTestimonial.id || safeIndex}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="flex flex-col items-center"
                >
                  {/* Rating */}
                  <div className="flex items-center gap-1 text-amber-400 mb-1.5 sm:mb-2">
                    {[...Array(Math.max(1, Math.min(5, activeTestimonial.rating || 5)))].map((_, i) => (
                      <LuStar key={i} className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-400 stroke-amber-400" />
                    ))}
                  </div>

                  {/* Quote Text */}
                  <p className="text-sm sm:text-base md:text-lg lg:text-xl font-normal text-gray-700 leading-relaxed max-w-2xl">
                    &ldquo;{activeTestimonial.quote}&rdquo;
                  </p>

                  {/* Author Info */}
                  <div className="mt-2.5 sm:mt-3 flex items-center justify-center flex-wrap gap-1.5 sm:gap-2 text-[11px] sm:text-xs md:text-sm">
                    <span className="font-bold text-gray-900">
                      {activeTestimonial.name}
                    </span>
                    {(activeTestimonial.role || activeTestimonial.company) && (
                      <>
                        <span className="text-gray-300">•</span>
                        <span className="text-gray-500">
                          {activeTestimonial.role && activeTestimonial.company
                            ? `${activeTestimonial.role}, ${activeTestimonial.company}`
                            : activeTestimonial.company || activeTestimonial.role}
                        </span>
                      </>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Next Button */}
            <button
              type="button"
              onClick={handleNext}
              aria-label={data.nextLabel}
              className="w-10 h-10 sm:w-12 sm:h-12 md:w-13 md:h-13 rounded-full border border-gray-200 bg-white text-gray-700 hover:text-white hover:bg-primary hover:border-primary shadow-xs hover:shadow-md flex items-center justify-center shrink-0 transition-all duration-300 ease-in-out cursor-pointer active:scale-90"
            >
              <LuChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
