"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FiChevronRight } from "react-icons/fi";
import { ServicesHeroData } from "@/types/service/servicesHero";

interface ServicesHeroProps {
  data?: ServicesHeroData | null;
}

export default function ServicesHero({ data }: ServicesHeroProps) {
  const router = useRouter();
  const [isClicked, setIsClicked] = useState(false);

  if (data && data.active === false) {
    return null;
  }

  const bgImage =
    typeof data?.backgroundImage === "string" && data.backgroundImage.trim().length > 0
      ? data.backgroundImage.trim()
      : "/images/hero-bg.png";
  const parentLabel = data?.breadcrumb?.parentLabel || "Home";
  const parentHref = data?.breadcrumb?.parentHref || "/";
  const currentLabel = data?.breadcrumb?.label || "Services";

  const titleText = data?.title || "Comprehensive Corporate Services for ";
  const highlightedTitle = data?.highlightedTitle || "UAE Business Growth";
  const subheading =
    data?.subheading ||
    "Our Expertise & Solutions Tailored for Your Enterprise.";
  const description =
    data?.description ||
    "From company formation and lifetime visas to corporate tax compliance, office rentals, bank account opening, and digital branding — Emirate Hub delivers turnkey solutions to establish, scale, and manage your enterprise effortlessly.";
  const buttonText = data?.buttonText || "CONNECT WITH AN EXPERT";
  const buttonHref = data?.buttonHref || "/#contact-us";

  const buttonBg = data?.buttonBackgroundColor || "var(--brand-primary)";
  const buttonTextColor = data?.buttonTextColor || "var(--brand-white)";

  const handleClick = () => {
    setIsClicked(true);
    setTimeout(() => {
      setIsClicked(false);
      router.push(buttonHref);
    }, 400);
  };

  return (
    <section
      style={data?.backgroundColor ? { backgroundColor: data.backgroundColor } : undefined}
      className="relative w-full overflow-hidden pt-[calc(5rem+env(safe-area-inset-top,0px))] md:pt-20 lg:pt-22"
    >
      {/* Background Hero Image */}
      <Image
        src={bgImage}
        alt="Emirate Hub Services"
        fill
        priority
        sizes="100vw"
        className="object-cover object-top"
      />

      {/*
        ── STATIC SEAMLESS OVERLAY ──────────────────────────────────────────────
        Matches Home Hero:
          • Absolutely static — never flickers.
          • Top ~20% is fully transparent (navbar safe zone).
          • From 22% downward the dark+blur smoothly eases in for text readability.
          • Horizontal gradient fades right so the right side of the image stays clean.
        ────────────────────────────────────────────────────────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none z-5"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, transparent 20%, rgba(0,0,0,0.08) 26%, rgba(0,0,0,0.25) 32%, rgba(0,0,0,0.5) 40%, rgba(0,0,0,0.78) 50%, rgba(0,0,0,0.92) 60%, black 72%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, transparent 20%, rgba(0,0,0,0.08) 26%, rgba(0,0,0,0.25) 32%, rgba(0,0,0,0.5) 40%, rgba(0,0,0,0.78) 50%, rgba(0,0,0,0.92) 60%, black 72%)",
        }}
        aria-hidden="true"
      >
        {/* Backdrop blur — masked horizontally so only left region is blurred */}
        <div
          className="absolute inset-0"
          style={{
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            maskImage:
              "linear-gradient(to right, black 0%, black 30%, rgba(0,0,0,0.55) 52%, rgba(0,0,0,0.15) 70%, transparent 86%)",
            WebkitMaskImage:
              "linear-gradient(to right, black 0%, black 30%, rgba(0,0,0,0.55) 52%, rgba(0,0,0,0.15) 70%, transparent 86%)",
          }}
        />
        {/* Black gradient overlay on top of blur */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to right, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.65) 28%, rgba(0,0,0,0.38) 50%, rgba(0,0,0,0.12) 68%, transparent 84%)",
          }}
        />
      </div>

      {/* Hero Content */}
      <div className="relative z-10 flex min-h-screen flex-col lg:block">
        {/* Text block: normal flow on mobile/tablet so it can never be covered;
            only becomes an absolutely-centered min-h-screen block at lg+ */}
        <div className="site-container flex flex-1 items-center py-20 md:py-24 lg:min-h-screen lg:py-0">
          <div className="w-full flex flex-col items-center md:items-start lg:items-start text-center md:text-start lg:text-start">
            {/* Breadcrumb Navigation */}
            <div className="flex items-center gap-2 text-xs sm:text-sm text-black mb-4 bg-white/5 border border-white/10 px-4 py-1.5 rounded-full backdrop-blur-md">
              <Link href={parentHref} className="hover:text-white transition-colors">
                {parentLabel}
              </Link>
              <FiChevronRight className="w-3.5 h-3.5 text-black" />
              <span className="text-primary font-medium">{currentLabel}</span>
            </div>

            {/* Heading */}
            <h1
              style={data?.titleColor ? { color: data.titleColor } : undefined}
              className="text-[28px] font-medium leading-tight tracking-[-0.5px] lg:max-w-3xl text-white sm:text-[32px] md:text-[38px] md:leading-[1.15] md:tracking-[-1px] lg:text-[44px] lg:leading-[1.15] lg:tracking-[-1.5px]"
            >
              <span className="drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                {titleText}
              </span>
              <span
                style={data?.highlightColor ? { color: data.highlightColor } : undefined}
                className="relative inline-block isolate text-(--brand-primary) font-bold"
              >
                <span
                  aria-hidden="true"
                  className="absolute -inset-x-2.5 -inset-y-1 bg-black/50 blur-md rounded-lg -z-10 pointer-events-none"
                />
                {highlightedTitle}
              </span>
            </h1>

            {/* Sub Heading & Description */}
            <div className="mt-4 max-w-[95%] sm:max-w-[90%] md:mt-5 md:max-w-[85%] lg:mt-6 lg:max-w-212.5 space-y-3">
              <p
                style={data?.subheadingColor ? { color: data.subheadingColor } : undefined}
                className="text-[15px] sm:text-[16px] md:text-[18px] lg:text-[19px] font-bold lg:font-medium text-white/95 leading-snug"
              >
                {subheading}
              </p>
              <p
                style={data?.descriptionColor ? { color: data.descriptionColor } : undefined}
                className="text-[13px] sm:text-[14px] md:text-[15px] lg:text-[16px] leading-[1.6] text-white/80 font-medium lg:font-light"
              >
                {description}
              </p>
            </div>

            {/* Button */}
            <button
              type="button"
              onClick={handleClick}
              style={{
                "--hero-btn-bg": buttonBg,
                "--hero-btn-text": buttonTextColor,
              } as React.CSSProperties}
              className="group relative z-10 mt-6 h-11 sm:h-12 md:h-13 inline-flex items-center gap-4 sm:gap-5 md:gap-7 lg:gap-8 pl-3 pr-6 sm:pl-4 sm:pr-7 md:pl-4 md:pr-8 cursor-pointer overflow-hidden rounded-full transition-all duration-300 active:scale-95 select-none focus:outline-none"
            >
              {/* Round Circle background that animates on hover and click */}
              <span
                style={{ backgroundColor: "var(--hero-btn-bg)" }}
                className={`absolute left-0 top-0 rounded-full transition-all duration-500 ease-in-out group-hover:w-full group-hover:h-full group-active:w-full group-active:h-full z-0 shadow-sm ${
                  isClicked ? "w-full h-full" : "w-11 h-11 sm:w-12 sm:h-12 md:w-13 md:h-13"
                }`}
              />

              {/* Button Text */}
              <span
                className={`relative z-10 text-[12px] sm:text-[13px] md:text-[14px] font-normal text-(--hero-btn-text) group-hover:text-black group-active:text-black transition-colors duration-300 tracking-wider uppercase pl-2 ${
                  isClicked ? "text-black!" : ""
                }`}
              >
                {buttonText}
              </span>

              {/* Right Arrow */}
              <span
                className={`relative z-10 text-[20px] leading-none sm:text-[24px] md:text-[28px] text-(--hero-btn-text) group-hover:text-black group-active:text-black group-hover:translate-x-2 group-active:translate-x-2 transition-all duration-300 ease-in-out ${
                  isClicked ? "text-black! translate-x-2" : ""
                }`}
              >
                →
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
