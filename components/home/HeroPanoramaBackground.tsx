"use client";

import { useEffect, useLayoutEffect, useRef, useState, useCallback, type Ref } from "react";

import { pictureSources } from "@/src/web/picture-sources";
import type { Picture } from "@/src/web/site";

interface HeroPanoramaBackgroundProps {
  /** REQ-066: the hint on phones to swipe the picture. */
  swipeHint: string;
  images: Picture[];
}

/** REQ-072: one hero picture, with its phone and tablet pictures and its smaller copies. The pictures are decoration, so they have no alt text. */
/**
 * #203: `loading="lazy"`, so the copy for the other screen size (hidden by CSS) never loads, and the
 * first picture asks to come first.
 */
function HeroPicture({ picture, sizes, className, first = false, imgRef, onLoad }: { picture: Picture; sizes: string; className: string; first?: boolean; imgRef?: Ref<HTMLImageElement>; onLoad?: () => void }) {
  const { sources, srcSet, src, objectPosition } = pictureSources(picture);
  return (
    <picture className="contents">
      {sources.map((source) => (
        <source key={source.media} media={source.media} srcSet={source.srcSet} sizes={sizes} />
      ))}
      <img ref={imgRef} src={src} srcSet={srcSet} sizes={sizes} alt="" onLoad={onLoad} draggable={false} loading="lazy" fetchPriority={first ? "high" : undefined} className={className} style={{ objectPosition }} />
    </picture>
  );
}

export default function HeroPanoramaBackground({ images: imageList, swipeHint }: HeroPanoramaBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tracksRef = useRef<(HTMLDivElement | null)[]>([]);
  const firstImgRef = useRef<HTMLImageElement>(null);


  // Active image index + previous index (held visible during crossfade to prevent any brightness dip)
  const [currentIndex, setCurrentIndex] = useState(0);
  // #203: only the slides shown so far and the next one are on the page, so the next picture is
  // ready when it fades in, and the others load only when the slider reaches them.
  const [reached, setReached] = useState(1);
  if (currentIndex + 1 > reached) setReached(currentIndex + 1);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const currentIndexRef = useRef(0);
  useLayoutEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  // Detect large screen (width >= 1024px)
  const [isLgScreen, setIsLgScreen] = useState(false);

  useEffect(() => {
    const checkIsLg = () => {
      setIsLgScreen(window.innerWidth >= 1024);
    };
    checkIsLg();
    window.addEventListener("resize", checkIsLg);
    return () => window.removeEventListener("resize", checkIsLg);
  }, []);

  // Track pan direction on small screens: 'ltr' (slides 0 -> -maxPan) or 'rtl' (slides -maxPan -> 0)
  const directionRef = useRef<"ltr" | "rtl">("ltr");
  const isInitialMountedRef = useRef(false);

  // Per-image pan positions for mobile so outgoing images don't snap
  const panPositionsRef = useRef<number[]>([0, 0, 0, 0]);

  const stateRef = useRef({
    targetX: 0,
    imageWidth: 1400,
    containerWidth: 400,
    isDragging: false,
    startX: 0,
    lastX: 0,
    velocityX: 0,
    lastTime: 0,
    idleTimer: 0,
    userHasInteracted: false,
  });

  const [hasInteracted, setHasInteracted] = useState(false);

  // Randomly pick initial direction (ltr or rtl) on mount
  useEffect(() => {
    if (!isInitialMountedRef.current) {
      isInitialMountedRef.current = true;
      const initialDir = Math.random() < 0.5 ? "ltr" : "rtl";
      directionRef.current = initialDir;

      if (initialDir === "rtl") {
        const maxPan = Math.max(
          0,
          stateRef.current.imageWidth - stateRef.current.containerWidth
        );
        stateRef.current.targetX = -maxPan;
        panPositionsRef.current[0] = -maxPan;
        const track = tracksRef.current[0];
        if (track) {
          track.style.transform = `translate3d(${(-maxPan).toFixed(2)}px, 0, 0)`;
        }
      }
    }
  }, []);

  // 5-second rotation timer: alternates slide direction for each next image
  useEffect(() => {
    if (imageList.length <= 1) return;

    const timer = setInterval(() => {
      if (stateRef.current.isDragging) return;

      const outgoing = currentIndexRef.current;
      const nextIndex = (outgoing + 1) % imageList.length;

      // Keep outgoing image visible underneath so there is ZERO opacity gap
      setPrevIndex(outgoing);

      // Alternate direction for the next image (ltr -> rtl, rtl -> ltr)
      const nextDir = directionRef.current === "ltr" ? "rtl" : "ltr";
      directionRef.current = nextDir;

      const maxPan = Math.max(
        0,
        stateRef.current.imageWidth - stateRef.current.containerWidth
      );
      const startX = nextDir === "ltr" ? 0 : -maxPan;

      stateRef.current.targetX = startX;
      stateRef.current.idleTimer = performance.now();
      panPositionsRef.current[nextIndex] = startX;

      const track = tracksRef.current[nextIndex];
      if (track) {
        track.style.transform = `translate3d(${startX.toFixed(2)}px, 0, 0)`;
      }

      setCurrentIndex(nextIndex);

      // Clear prevIndex slightly after the crossfade finishes (duration: desktop 1800ms, mobile 1000ms)
      setTimeout(() => setPrevIndex(null), 1950);
    }, 5000);

    return () => clearInterval(timer);
  }, [imageList.length]);

  // When active image changes on mobile, record idle timer
  useEffect(() => {
    stateRef.current.idleTimer = performance.now();
  }, [currentIndex]);

  // Measure single image width based on container height & natural aspect ratio
  const measureImage = useCallback(() => {
    if (!containerRef.current) return;
    const containerHeight =
      containerRef.current.clientHeight || window.innerHeight;
    const containerWidth =
      containerRef.current.clientWidth || window.innerWidth;

    stateRef.current.containerWidth = containerWidth;

    let width = 0;
    if (firstImgRef.current && firstImgRef.current.naturalWidth > 0) {
      const aspect =
        firstImgRef.current.naturalWidth / firstImgRef.current.naturalHeight;
      width = Math.round(containerHeight * aspect);
    } else {
      width = Math.round(containerHeight * 1.694);
    }

    stateRef.current.imageWidth = Math.max(width, containerWidth);

    // If initial direction is rtl and user hasn't interacted, place image 0 at -maxPan
    if (
      !stateRef.current.userHasInteracted &&
      directionRef.current === "rtl" &&
      currentIndexRef.current === 0
    ) {
      const maxPan = Math.max(0, stateRef.current.imageWidth - containerWidth);
      stateRef.current.targetX = -maxPan;
      panPositionsRef.current[0] = -maxPan;
      const track = tracksRef.current[0];
      if (track) {
        track.style.transform = `translate3d(${(-maxPan).toFixed(2)}px, 0, 0)`;
      }
    }
  }, []);

  useEffect(() => {
    measureImage();
    window.addEventListener("resize", measureImage);
    return () => window.removeEventListener("resize", measureImage);
  }, [measureImage]);

  // Animation loop (runs only on screens < lg)
  useEffect(() => {
    let animationFrameId: number;
    const state = stateRef.current;

    const animate = () => {
      // On large screens (>= 1024px), the image is completely still (NOT moving)
      if (window.innerWidth >= 1024) {
        animationFrameId = requestAnimationFrame(animate);
        return;
      }

      const now = performance.now();
      const activeIdx = currentIndexRef.current;
      const maxPan = Math.max(0, state.imageWidth - state.containerWidth);

      // Slow, subtle auto-swipe when user is idle
      if (!state.isDragging && now - state.idleTimer > 1200) {
        const dir = directionRef.current;
        if (dir === "ltr") {
          // Slide from left to right (targetX decreases towards -maxPan)
          if (state.targetX > -maxPan) {
            state.targetX -= 0.42; // Smooth, moderate cinematic auto-glide
            if (state.targetX <= -maxPan) {
              state.targetX = -maxPan;
              if (imageList.length <= 1) {
                directionRef.current = "rtl";
              }
            }
          }
        } else {
          // Slide from right to left (targetX increases towards 0)
          if (state.targetX < 0) {
            state.targetX += 0.42; // Smooth, moderate cinematic auto-glide
            if (state.targetX >= 0) {
              state.targetX = 0;
              if (imageList.length <= 1) {
                directionRef.current = "ltr";
              }
            }
          }
        }
      }

      // Smooth lerp damping
      const currentVal = panPositionsRef.current[activeIdx] ?? 0;
      const lerp = state.isDragging ? 0.25 : 0.08;
      let nextVal = currentVal + (state.targetX - currentVal) * lerp;

      // Strictly clamp within [ -maxPan, 0 ] so image never exposes black edges or seams
      nextVal = Math.max(-maxPan, Math.min(0, nextVal));
      panPositionsRef.current[activeIdx] = nextVal;

      const track = tracksRef.current[activeIdx];
      if (track) {
        track.style.transform = `translate3d(${nextVal.toFixed(2)}px, 0, 0)`;
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [imageList.length]);

  // Pointer event handlers for touch swipe & mouse drag (disabled on lg screen)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 1024) return;
    if (e.button !== 0) return;

    const state = stateRef.current;
    state.isDragging = true;
    state.startX = e.clientX;
    state.lastX = e.clientX;
    state.velocityX = 0;
    state.lastTime = performance.now();
    state.idleTimer = performance.now();

    if (!state.userHasInteracted) {
      state.userHasInteracted = true;
      setHasInteracted(true);
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 1024) return;
    const state = stateRef.current;
    if (!state.isDragging) return;

    const now = performance.now();
    const dx = e.clientX - state.lastX;
    state.lastX = e.clientX;

    const maxPan = Math.max(0, state.imageWidth - state.containerWidth);
    // Move targetX clamped within [ -maxPan, 0 ]
    state.targetX = Math.max(-maxPan, Math.min(0, state.targetX + dx * 1.15));

    const dt = Math.max(now - state.lastTime, 8);
    state.velocityX = (dx / dt) * 16;
    state.lastTime = now;
    state.idleTimer = now;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 1024) return;
    const state = stateRef.current;
    if (!state.isDragging) return;
    state.isDragging = false;

    const maxPan = Math.max(0, state.imageWidth - state.containerWidth);
    // Apply inertia within bounds
    const momentum = Math.max(Math.min(state.velocityX * 10, 250), -250);
    state.targetX = Math.max(-maxPan, Math.min(0, state.targetX + momentum));
    state.idleTimer = performance.now();

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 1024) return;
    const state = stateRef.current;
    const maxPan = Math.max(0, state.imageWidth - state.containerWidth);
    if (Math.abs(e.deltaX) > 2) {
      state.targetX = Math.max(
        -maxPan,
        Math.min(0, state.targetX - e.deltaX * 0.9)
      );
      state.idleTimer = performance.now();
      if (!state.userHasInteracted) {
        state.userHasInteracted = true;
        setHasInteracted(true);
      }
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className="absolute inset-0 select-none overflow-hidden touch-pan-y cursor-grab active:cursor-grabbing lg:cursor-default z-0"
      style={{ touchAction: isLgScreen ? "auto" : "pan-y" }}
    >
      {/* 1. Large screens (>= 1024px): completely stationary, NOT moving, with 5s timer and smooth 1.8s crossfade */}
      <div className="hidden lg:block absolute inset-0">
        {imageList.map((picture, imgIdx) => {
          const isActive = imgIdx === currentIndex;
          const isPrev  = imgIdx === prevIndex;
          return (
            <div
              key={picture.url}
              className={`absolute inset-0 transition-opacity duration-1800 ease-in-out ${
                isActive
                  ? "opacity-100 z-10"
                  : isPrev
                  ? "opacity-100 z-5 pointer-events-none"
                  : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              {imgIdx <= reached && <HeroPicture
                picture={picture}
                first={imgIdx === 0}
                sizes="100vw"
                className="w-full h-full object-cover select-none pointer-events-none"
              />}
            </div>
          );
        })}
      </div>

      {/* 2. Mobile & Tablet screens (< 1024px): single-image clamped pan with slow auto-swipe, NO seams, transitions only on timer */}
      <div className="block lg:hidden absolute inset-0">
        {imageList.map((picture, imgIdx) => {
          const isActive = imgIdx === currentIndex;
          const isPrev  = imgIdx === prevIndex;
          return (
            <div
              key={picture.url}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive
                  ? "opacity-100 z-10"
                  : isPrev
                  ? "opacity-100 z-5 pointer-events-none"
                  : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              <div
                ref={(el) => {
                  tracksRef.current[imgIdx] = el;
                }}
                className="absolute inset-y-0 left-0 h-full flex will-change-transform"
                style={{
                  // Starting position only. The effects above move the track directly.
                  transform: "translate3d(0.00px, 0, 0)",
                }}
              >
                {/* The panorama is wider than the screen, so it may use a wider copy. */}
                {imgIdx <= reached && <HeroPicture
                  picture={picture}
                  first={imgIdx === 0}
                  sizes="150vw"
                  imgRef={imgIdx === 0 ? firstImgRef : undefined}
                  onLoad={imgIdx === 0 ? measureImage : undefined}
                  className="h-full w-auto max-w-none select-none pointer-events-none object-cover"
                />}
              </div>
            </div>
          );
        })}
      </div>

      {/* Cinematic overlays removed from full panorama; gradient is localized exclusively behind text in Hero.tsx */}

      {/* Interactive Engagement Hint: hidden on lg screens */}
      <div
        className={`absolute bottom-6 right-6 md:bottom-8 md:right-10 z-30 pointer-events-none transition-all duration-700 ease-out hidden sm:flex lg:hidden items-center gap-2.5 px-4 py-2 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white/90 shadow-xl ${hasInteracted ? "opacity-0 translate-y-2" : "opacity-100 translate-y-0"
          }`}
      >
        <span className="flex items-center gap-1 text-(--brand-primary) font-bold text-xs tracking-widest animate-pulse">
          <span>◀</span>
          <span>▶</span>
        </span>
        <span className="text-xs font-medium tracking-wide">
          {swipeHint}
        </span>
      </div>
    </div>
  );
}
