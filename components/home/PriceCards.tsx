import EnquiryLink from "@/components/common/EnquiryLink";
import Reveal from "@/components/common/Reveal";
import {
  LuGlobe,
  LuBuilding2,
  LuBadgeCheck,
  LuArrowRight,
  LuCheck,
  LuBriefcaseBusiness,
  LuShieldCheck,
  LuLandmark,
  LuFileText,
  LuTrendingUp,
  LuZap,
} from "react-icons/lu";
import { PricingData } from "@/types/home/pricing";

// Dynamic icon mapping helper
const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  briefcase: LuBriefcaseBusiness,
  building: LuBuilding2,
  "badge-check": LuBadgeCheck,
  globe: LuGlobe,
  shield: LuShieldCheck,
  landmark: LuLandmark,
  file: LuFileText,
  zap: LuZap,
  trending: LuTrendingUp,
};

interface PriceCardsProps {
  data: PricingData;
}

export default function PriceCards({ data: propData }: PriceCardsProps) {
  const data = propData;

  return (
    <section
      className="py-16 md:py-24 bg-(--brand-coolBackground) overflow-hidden"
    >
      <div className="site-container">
        {/* Subtitle Header Section */}
        <Reveal
          from={-16}
          className="flex flex-col items-center text-center max-w-3xl mx-auto mb-12 md:mb-16 px-4"
        >
          {data.badge && (
            <span className="text-xs md:text-sm font-semibold tracking-[0.25em] text-gray-400 uppercase mb-3">
              {data.badge}
            </span>
          )}
          <h2
            className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 tracking-tight leading-tight mb-4"
          >
            {data.title}{" "}
            {data.highlightedTitle && (
              <span
                className="text-primary"
              >
                {data.highlightedTitle}
              </span>
            )}
          </h2>
          {data.description && (
            <p
              className="text-gray-500 text-sm md:text-base leading-relaxed max-w-2xl font-light"
            >
              {data.description}
            </p>
          )}
        </Reveal>

        {/* Pricing Cards Grid */}
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch"
        >
          {data.cards.map((card, index) => {
            // #199: the icon the editor chose (Services → Price card); one is needed with a price.
            const IconComponent = ICON_MAP[card.icon];
            const isLastCard = index === data.cards.length - 1;
            const isCenterOrPopular =
              card.isPopular === true ||
              index === 1;

            const cardBg =
              (isCenterOrPopular ? "var(--brand-primary)" : "var(--brand-white)");
            const btnBg =
              (isCenterOrPopular ? "var(--brand-white)" : "transparent");
            const btnText =
              (isCenterOrPopular ? "var(--brand-primary)" : "var(--brand-darkBackground)");
            const btnBorder =
              (isCenterOrPopular ? "var(--brand-darkBackground)" : "var(--brand-darkBackground)");

            return (
              <Reveal
                key={card.id || index}
                delay={0.05 + index * 0.12}
                style={{
                  backgroundColor: cardBg,
                  borderColor: isCenterOrPopular ? cardBg : undefined,
                }}
                className={`group relative rounded-3xl p-7 md:p-9 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:-translate-y-2 transition-all duration-300 ease-out flex flex-col justify-between border ${
                  isCenterOrPopular
                    ? "text-white shadow-xl hover:shadow-[0_20px_50px_color-mix(in_srgb,_var(--brand-primary)_28%,_transparent)]"
                    : "text-gray-900 border-gray-100/90 hover:border-secondary/30 hover:shadow-[0_20px_45px_rgba(0,0,0,0.08)]"
                } ${isLastCard ? "md:col-span-2 lg:col-span-1" : ""}`}
              >
                {/* Popular / Recommended Floating Tag */}
                {isCenterOrPopular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-10 bg-white text-primary text-[11px] font-extrabold tracking-widest uppercase px-4 py-1 rounded-full shadow-md flex items-center gap-1.5 select-none border border-primary/20">
                    <span>{card.badge}</span>
                  </div>
                )}

                <div>
                  {/* Top Row: Modern Icon & Badge */}
                  <div className="flex items-center justify-between mb-6">
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 ease-in-out shadow-xs group-hover:scale-105 ${
                        isCenterOrPopular
                          ? "bg-white/15 text-white border border-white/20 backdrop-blur-xs group-hover:bg-white group-hover:text-primary"
                          : "bg-secondary/10 text-secondary group-hover:bg-secondary group-hover:text-secondary-foreground"
                      }`}
                    >
                      {IconComponent && <IconComponent className="w-7 h-7" />}
                    </div>

                    {!isCenterOrPopular && (
                      <span className="text-[11px] font-semibold tracking-wider uppercase px-3 py-1 rounded-full bg-gray-100 text-gray-600 group-hover:bg-secondary/10 group-hover:text-secondary transition-colors duration-300">
                        {card.badge}
                      </span>
                    )}
                  </div>

                  {/* Title (Guaranteed Single Line) */}
                  <h3
                    className={`text-lg sm:text-xl lg:text-[17px] xl:text-xl font-bold tracking-tight truncate whitespace-nowrap mb-2 ${
                      isCenterOrPopular ? "text-white" : "text-gray-900"
                    }`}
                    title={card.title}
                  >
                    {card.title}
                  </h3>

                  {/* Short Tagline */}
                  <p
                    className={`text-xs sm:text-[13px] leading-relaxed font-normal mb-6 min-h-9.5 ${
                      isCenterOrPopular ? "text-white" : "text-gray-500"
                    }`}
                  >
                    {card.tagline}
                  </p>

                  {/* Price Block */}
                  <div
                    className={`pb-6 border-b ${
                      isCenterOrPopular ? "border-white/20" : "border-gray-100"
                    }`}
                  >
                    {card.startingAt && (
                      <span
                        className={`text-xs font-medium tracking-wide block mb-1.5 ${
                          isCenterOrPopular ? "text-white" : "text-gray-400"
                        }`}
                      >
                        {card.startingAt}
                      </span>
                    )}
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={`text-sm sm:text-base font-semibold ${
                          isCenterOrPopular ? "text-white" : "text-gray-500"
                        }`}
                      >
                        {card.currency}
                      </span>
                      <span
                        className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${
                          isCenterOrPopular ? "text-white" : "text-gray-900"
                        }`}
                      >
                        {card.price}
                      </span>
                    </div>
                  </div>

                  {/* Features List */}
                  <div className="py-6 space-y-3">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-widest block mb-1 ${
                        isCenterOrPopular ? "text-white" : "text-gray-400"
                      }`}
                    >
                      {card.featuresHeading}
                    </span>
                    {card.features.map((feature, fIndex) => (
                      <div key={fIndex} className="flex items-start gap-2.5">
                        <div
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            isCenterOrPopular
                              ? "bg-white/20 text-white border border-white/30"
                              : "bg-secondary/10 text-secondary"
                          }`}
                        >
                          <LuCheck className="w-2.5 h-2.5 stroke-3 text-current" />
                        </div>
                        <span
                          className={`text-xs sm:text-sm font-normal leading-tight ${
                            isCenterOrPopular ? "text-white" : "text-gray-600"
                          }`}
                        >
                          {feature}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Enquire Now CTA Button */}
                <div className="pt-2">
                  <EnquiryLink
                    href={card.buttonHref}
                    style={{
                      "--card-btn-bg": btnBg,
                      "--card-btn-text": btnText,
                      "--card-btn-border": btnBorder,
                    } as React.CSSProperties}
                    className={`group/btn w-full py-3.5 px-6 rounded-xl font-semibold text-xs tracking-wider uppercase border transition-all duration-300 ease-in-out flex items-center justify-center gap-2 cursor-pointer shadow-xs hover:shadow-md select-none active:scale-[0.98] ${
                      isCenterOrPopular
                        ? "bg-[var(--card-btn-bg)] text-[var(--card-btn-text)] border-[var(--card-btn-border)] hover:bg-white/90 hover:text-primary font-bold"
                        : "bg-[var(--card-btn-bg)] text-[var(--card-btn-text)] border-[var(--card-btn-border)] hover:bg-secondary hover:text-secondary-foreground"
                    }`}
                  >
                    <span>{card.buttonText}</span>
                    <span className="sr-only"> {card.title}</span>
                    <LuArrowRight className="w-4 h-4 group-hover/btn:translate-x-1.5 transition-transform duration-300 ease-in-out" />
                  </EnquiryLink>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
