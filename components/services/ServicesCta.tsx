"use client";

import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";

interface ServicesCtaProps {
  data: {
    active?: boolean;
    tag?: string;
    title?: string;
    description?: string;
    buttonText?: string;
    buttonHref: string;
  };
}

export default function ServicesCta({ data }: ServicesCtaProps) {
  const finalTag = data.tag;
  const finalTitle = data.title;
  const finalDesc = data.description;
  const finalBtnText = data.buttonText;
  const finalBtnHref = data.buttonHref;

  return (
    <section
      className="py-16 md:py-24 bg-black text-white relative overflow-hidden"
    >
      {/* Subtle background red glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-primary/10 blur-[130px] rounded-full pointer-events-none" />

      <div className="site-container relative z-10">
        <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
          {finalTag && (
            <span
              className="text-xs sm:text-sm font-semibold tracking-[0.25em] text-primary-on-dark uppercase mb-3"
            >
              {finalTag}
            </span>
          )}
          <h2
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white mb-6 leading-tight"
          >
            {finalTitle}
          </h2>
          <p
            className="text-gray-300 text-sm sm:text-base md:text-lg font-light leading-relaxed max-w-2xl mb-8"
          >
            {finalDesc}
          </p>
          <Link
            href={finalBtnHref}
            className="inline-flex items-center gap-3 px-8 py-4 rounded-full bg-primary hover:bg-[color-mix(in_srgb,_var(--brand-primary)_88%,_black)] text-white font-semibold text-xs sm:text-sm tracking-wider uppercase transition-all duration-300 shadow-lg hover:shadow-primary/30 active:scale-95 cursor-pointer"
          >
            <span>{finalBtnText}</span>
            <FiArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
