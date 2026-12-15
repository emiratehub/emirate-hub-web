"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiArrowRight, FiCheck } from "react-icons/fi";
import rawServicesListData from "@/data/service/servicesList.json";
import { ServicesListData, ServiceItem } from "@/types/service/servicesList";

interface ServicesListProps {
  services?: ServiceItem[];
  data?: ServicesListData | null;
}

export default function ServicesList({ services: propServices, data: propData }: ServicesListProps) {
  const data: ServicesListData = propData || (rawServicesListData as ServicesListData);
  const [activeHash, setActiveHash] = useState<string>("");

  const activeServices = useMemo(() => {
    const rawList = propServices && propServices.length > 0 ? propServices : data.services;
    return rawList.filter((service) => service.active !== false);
  }, [propServices, data.services]);

  useEffect(() => {
    const scrollToHash = () => {
      if (typeof window !== "undefined" && window.location.hash) {
        const targetId = window.location.hash.replace("#", "");
        setActiveHash(targetId);

        setTimeout(() => {
          const element = document.getElementById(targetId);
          if (element) {
            const navOffset = 96;
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - navOffset;

            window.scrollTo({
              top: offsetPosition,
              behavior: "smooth",
            });
          }
        }, 150);
      }
    };

    scrollToHash();
    window.addEventListener("hashchange", scrollToHash);
    return () => window.removeEventListener("hashchange", scrollToHash);
  }, []);

  const pillsContainerRef = useRef<HTMLDivElement>(null);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const dragInfo = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasDragged: false,
  });

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pillsContainerRef.current) return;
    dragInfo.current.isDown = true;
    setIsMouseDown(true);
    dragInfo.current.startX = e.pageX - pillsContainerRef.current.offsetLeft;
    dragInfo.current.scrollLeft = pillsContainerRef.current.scrollLeft;
    dragInfo.current.hasDragged = false;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragInfo.current.isDown || !pillsContainerRef.current) return;
    const x = e.pageX - pillsContainerRef.current.offsetLeft;
    const walk = (x - dragInfo.current.startX) * 1.35;
    if (Math.abs(walk) > 4) {
      dragInfo.current.hasDragged = true;
    }
    pillsContainerRef.current.scrollLeft = dragInfo.current.scrollLeft - walk;
  };

  const handleMouseUp = () => {
    dragInfo.current.isDown = false;
    setIsMouseDown(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!pillsContainerRef.current) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
      pillsContainerRef.current.scrollLeft += e.deltaY;
    }
  };

  const handlePillClick = (id: string) => {
    if (dragInfo.current.hasDragged) {
      return;
    }
    setActiveHash(id);
    const element = document.getElementById(id);
    if (element) {
      const navOffset = 96;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
      window.history.pushState(null, "", `#${id}`);
    }

    const pillBtn = document.getElementById(`pill-${id}`);
    if (pillBtn && pillsContainerRef.current) {
      const container = pillsContainerRef.current;
      const pillLeft = pillBtn.offsetLeft;
      const pillWidth = pillBtn.offsetWidth;
      const containerWidth = container.offsetWidth;
      container.scrollTo({
        left: pillLeft - containerWidth / 2 + pillWidth / 2,
        behavior: "smooth",
      });
    }
  };

  if (activeServices.length === 0) {
    return null;
  }

  return (
    <section className="py-12 sm:py-16 md:py-20 bg-(--brand-warmBackground)/60 overflow-hidden">
      <div className="site-container">
        {/* Category Pills Navigation Bar */}
        <div className="mb-8 sm:mb-10 md:mb-12">
          <div
            ref={pillsContainerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            className={`flex items-center justify-start overflow-x-auto py-2 px-1 sm:px-2 gap-2.5 sm:gap-3 no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] touch-pan-x select-none ${
              isMouseDown ? "cursor-grabbing scroll-auto" : "cursor-grab scroll-smooth"
            }`}
          >
            {activeServices.map((service) => {
              const serviceId = service.slug || service.id;
              const isActive = activeHash === serviceId;
              return (
                <button
                  id={`pill-${serviceId}`}
                  key={serviceId}
                  type="button"
                  onClick={() => handlePillClick(serviceId)}
                  className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-semibold tracking-wider whitespace-nowrap transition-all duration-300 border select-none shrink-0 ${
                    isActive
                      ? "bg-primary text-white border-primary shadow-md scale-105"
                      : "bg-white text-gray-700 border-gray-200 hover:border-primary hover:text-primary shadow-xs"
                  }`}
                >
                  <span className="opacity-70 mr-1.5">{service.number}.</span>
                  <span>{service.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Alternating Services Cards List */}
        <div className="space-y-10 sm:space-y-12 md:space-y-14 lg:space-y-16">
          {activeServices.map((service, index) => {
            const isEven = index % 2 === 1; // 2nd, 4th, 6th rows: Image Left, Details Right
            const serviceId = service.slug || service.id;
            const isTargeted = activeHash === serviceId;
            const features = service.keyFeatures || service.features || [];
            const serviceImage =
              typeof service.image === "string" && service.image.trim().length > 0
                ? service.image.trim()
                : `/images/service-${(index % 3) + 1}.jpg`;

            return (
              <div
                key={serviceId}
                id={serviceId}
                className={`scroll-mt-24 md:scroll-mt-28 rounded-3xl p-4 sm:p-6 md:p-8 transition-all duration-500 ${
                  isTargeted
                    ? "bg-white ring-2 ring-primary/40 shadow-xl"
                    : "bg-transparent"
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
                  {/* Image Column */}
                  <div
                    className={`order-1 lg:col-span-6 ${
                      isEven ? "lg:order-1" : "lg:order-2"
                    }`}
                  >
                    <Link
                      href={`/services/${serviceId}`}
                      className="block relative w-full max-w-lg mx-auto lg:max-w-none aspect-[4/3] sm:aspect-[16/10] md:aspect-[16/10] lg:aspect-[4/3] rounded-3xl overflow-hidden shadow-[0_12px_35px_rgba(0,0,0,0.08)] group bg-gray-200 cursor-pointer"
                    >
                      <Image
                        src={serviceImage}
                        alt={service.title}
                        fill
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      {/* Number Overlay Badge */}
                      <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md text-white text-xs sm:text-sm font-bold px-3 py-1.5 rounded-full border border-white/20">
                        {service.number}
                      </div>
                    </Link>
                  </div>

                  {/* Details Column */}
                  <div
                    className={`order-2 lg:col-span-6 flex flex-col justify-center ${
                      isEven ? "lg:order-2" : "lg:order-1"
                    }`}
                  >
                    {/* Header Tag */}
                    <div className="flex items-center gap-3 mb-2.5">
                      <span className="text-sm font-bold text-primary tracking-widest">
                        {service.number}
                      </span>
                      <span className="h-px w-8 bg-primary/40" />
                      <span className="text-xs font-semibold uppercase tracking-widest text-gray-400">
                        {service.tag}
                      </span>
                    </div>

                    {/* Title */}
                    <Link href={`/services/${serviceId}`}>
                      <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 tracking-tight leading-tight mb-3 sm:mb-4 hover:text-primary transition-colors cursor-pointer">
                        {service.title}
                      </h2>
                    </Link>

                    {/* Full Description */}
                    <p className="text-gray-600 text-sm sm:text-base md:text-lg leading-relaxed font-light mb-5">
                      {service.description}
                    </p>

                    {/* Key Features Bullet List */}
                    {features.length > 0 && (
                      <div className="space-y-2 mb-6 sm:mb-7">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          {service.featuresHeading || "Key Highlights:"}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {features.map((feature: string, fIdx: number) => (
                            <div
                              key={fIdx}
                              className="flex items-start gap-2 text-xs sm:text-sm text-gray-700"
                            >
                              <span className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                                <FiCheck className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                              <span>{feature}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons: View Details & Enquire */}
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        href={`/services/${serviceId}`}
                        className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full border border-primary bg-primary text-white hover:bg-[color-mix(in_srgb,_var(--brand-primary)_88%,_black)] font-semibold text-xs tracking-wider uppercase transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer active:scale-95"
                      >
                        <span>VIEW DETAILS</span>
                        <FiArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-300 ease-in-out" />
                      </Link>
                      <Link
                        href={`/?slug=${encodeURIComponent(serviceId)}&service=${encodeURIComponent(service.title)}#contact-us`}
                        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-gray-300 text-gray-700 hover:border-gray-900 hover:text-gray-900 font-semibold text-xs tracking-wider uppercase transition-all duration-300 cursor-pointer active:scale-95"
                      >
                        <span>ENQUIRE NOW</span>
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Divider Line between services */}
                {index !== activeServices.length - 1 && (
                  <div className="w-full h-px bg-gray-300/50 mt-10 sm:mt-12 md:mt-14" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
