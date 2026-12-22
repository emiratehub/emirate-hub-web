"use client";

import { useSiteText } from "@/components/common/SiteText";
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import SitePicture from "@/components/common/SitePicture";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FiMenu, FiX, FiPhone, FiArrowRight } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import type { SiteData } from "@/src/web/site";

// usePathname already re-renders the bar on navigation, so there is nothing to subscribe to.
const noSubscription = () => () => {};

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

interface NavbarProps {
  data: SiteData;
}

export default function Navbar({ data }: NavbarProps) {
  const t = useSiteText()?.header;
  const navLinks = data.menu.map((link) => ({ label: link.name, href: link.href }));
  const { phone, phoneHref, whatsappUrl } = data;

  // ADR-0011: the header uses the brand colours (R4: its old shades merge into these).
  const colorVars = {
    "--nav-bg": "var(--brand-lines)",
    "--nav-link": "var(--brand-darkBackground)",
    "--nav-link-active": "var(--brand-primaryOnGlass)", // ADR-0026 W14: readable over a picture too
    "--nav-phone": "var(--brand-darkBackground)",
  } as React.CSSProperties;

  const pathname = usePathname();
  const router = useRouter();
  // The server always renders "/"; the browser then uses the real address.
  const activePath = useSyncExternalStore(
    noSubscription,
    () => window.location.pathname || "/",
    () => "/"
  );

  const isLinkActive = (href: string) => {
    if (!href) return false;
    if (href.startsWith("/#") || href.startsWith("#")) return false;

    let target = href;
    try {
      if (href.startsWith("http://") || href.startsWith("https://")) {
        target = new URL(href).pathname;
      }
    } catch {
      // keep target
    }

    const cleanTarget = target.length > 1 && target.endsWith("/") ? target.slice(0, -1) : target;
    const current = (activePath || pathname || (typeof window !== "undefined" ? window.location.pathname : "/")) || "/";
    const cleanCurrent = current.length > 1 && current.endsWith("/") ? current.slice(0, -1) : current;

    if (cleanTarget === "/" || cleanTarget === "") {
      return cleanCurrent === "/" || cleanCurrent === "";
    }

    return cleanCurrent === cleanTarget || cleanCurrent.startsWith(`${cleanTarget}/`);
  };
  const [isVisible, setIsVisible] = useState(true);
  const isScrolled = useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > 20,
    () => false
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const lastScrollY = useRef(0);

  const scrollToSection = (targetId: string) => {
    const element = document.getElementById(targetId);
    if (element) {
      const navOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
      window.history.pushState(null, "", `#${targetId}`);
    }
  };

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    setIsMobileMenuOpen(false);

    if (href.startsWith("/#") || href.startsWith("#")) {
      e.preventDefault();
      const targetId = href.replace(/^\/?#/, "");

      if (pathname === "/") {
        setTimeout(() => {
          scrollToSection(targetId);
        }, 150);
      } else {
        router.push(`/#${targetId}`);
      }
    }
  };

  // Show the bar and close the menu when the page changes
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setIsVisible(true);
    setIsMobileMenuOpen(false);
  }

  // Scroll to hash on page transition or direct load
  useEffect(() => {
    if (typeof window !== "undefined") {
      lastScrollY.current = window.scrollY;

      if (window.location.hash) {
        const hash = window.location.hash.replace("#", "");
        const timer = setTimeout(() => {
          scrollToSection(hash);
        }, 300);
        return () => clearTimeout(timer);
      }
    }
  }, [pathname]);

  // Close mobile menu on outside touch/click or background scroll
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const handleOutsideInteraction = (e: MouseEvent | TouchEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };

    const handleBackgroundScroll = () => {
      setIsMobileMenuOpen(false);
    };

    // Close when user scrolls window or touches outside
    window.addEventListener("scroll", handleBackgroundScroll, { passive: true });
    window.addEventListener("wheel", handleBackgroundScroll, { passive: true });
    document.addEventListener("mousedown", handleOutsideInteraction);
    document.addEventListener("touchstart", handleOutsideInteraction, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleBackgroundScroll);
      window.removeEventListener("wheel", handleBackgroundScroll);
      document.removeEventListener("mousedown", handleOutsideInteraction);
      document.removeEventListener("touchstart", handleOutsideInteraction);
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Scroll direction detection
      if (currentScrollY <= 20) {
        // At the very top, always show navbar
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
        // Scrolling DOWN -> Hide navbar
        setIsVisible(false);
      } else if (currentScrollY < lastScrollY.current) {
        // Scrolling UP -> Reveal navbar
        setIsVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Pages with a full-bleed dark hero banner at the very top
  const hasDarkHeroAtTop =
    pathname === "/" || pathname === "/services";
  const showSolidNavbar = isScrolled || isMobileMenuOpen || !hasDarkHeroAtTop;

  return (
    <>
      {/* Outside Background Overlay - Closes navbar on touch or scroll */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            key="mobile-nav-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsMobileMenuOpen(false)}
            onTouchStart={() => setIsMobileMenuOpen(false)}
            onTouchMove={() => setIsMobileMenuOpen(false)}
            onWheel={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden cursor-pointer"
          />
        )}
      </AnimatePresence>

      <nav
        ref={navRef}
        style={colorVars}
        className={`fixed top-0 left-0 right-0 z-50 pt-[env(safe-area-inset-top,0px)] transition-all duration-300 ease-in-out ${isVisible || isMobileMenuOpen
            ? "translate-y-0 opacity-100"
            : "-translate-y-full opacity-0 pointer-events-none"
          }`}
      >
        <div
          className={`w-full transition-colors duration-300 ${showSolidNavbar
              ? `bg-(--nav-bg)/85 backdrop-blur-md shadow-lg border-b border-black/10`
              : `bg-(--nav-bg)/35 backdrop-blur-md border-b border-black/10`
            }`}
        >
          <div className="site-container">
            <div className="flex h-20 sm:h-22.5 items-center justify-between">
              {/* Logo */}
              <div className="shrink-0 flex items-center">
                <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="inline-flex justify-start items-center">
                  {data.logo && <SitePicture picture={data.logo}
                    priority
                    // #291: the widths below, so a phone loads the small copy, not one as wide as the screen.
                    sizes="(min-width: 1536px) 320px, (min-width: 1280px) 288px, (min-width: 640px) 240px, 208px"
                    className="h-auto w-52 sm:w-60 md:w-60 lg:w-60 xl:w-72 2xl:w-80 max-h-17.5 sm:max-h-18 lg:max-h-15 cursor-pointer object-contain object-left"
                  />}
                </Link>
              </div>

              {/* Desktop Navigation */}
              <div className="hidden items-center gap-7 xl:gap-9 lg:flex">
                {navLinks.map((link, index) => {
                  const isActive = isLinkActive(link.href);

                  return (
                    <Link
                      key={index}
                      href={link.href}
                      onClick={(e) => handleNavClick(e, link.href)}
                      style={isActive ? { color: "var(--nav-link-active)" } : undefined}
                      className={`text-[13px] tracking-wide transition-colors ${isActive
                          ? "font-semibold"
                          : "text-(--nav-link)/80 hover:text-(--nav-link)"
                        }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>

              {/* Right Side Info & Mobile Actions */}
              <div className="flex items-center gap-3 sm:gap-4 lg:hidden">
                {/* Mobile Menu Button */}
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                  aria-label={isMobileMenuOpen ? t?.closeMenu : t?.openMenu}
                  aria-expanded={isMobileMenuOpen}
                  style={{ color: "var(--nav-link)" }}
                  className={`flex items-center justify-center w-10 h-10 rounded-lg hover:bg-black/5 transition-colors cursor-pointer`}
                >
                  {isMobileMenuOpen ? <FiX size={26} /> : <FiMenu size={26} />}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Navigation Dropdown Menu */}
          <AnimatePresence>
            {isMobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: "easeInOut" }}
                className={`lg:hidden bg-(--nav-bg)/95 backdrop-blur-xl border-t border-black/10 overflow-hidden shadow-2xl`}
              >
                <div className="site-container py-5 flex flex-col space-y-2">
                  {navLinks.map((link, index) => {
                    const isActive = isLinkActive(link.href);

                    return (
                      <Link
                        key={index}
                        href={link.href}
                        onClick={(e) => {
                          setIsMobileMenuOpen(false);
                          handleNavClick(e, link.href);
                        }}
                        style={isActive ? { color: "var(--nav-link-active)" } : undefined}
                        className={`text-sm font-medium py-2.5 px-3.5 rounded-xl transition-all duration-200 flex items-center justify-between ${isActive
                            ? `font-semibold bg-black/5`
                            : `text-(--nav-link)/85 hover:text-(--nav-link) hover:bg-black/5`
                          }`}
                      >
                        <span>{link.label}</span>
                        <FiArrowRight className="w-4 h-4 opacity-40" />
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>

      {/* Sticky Quick Contact Icons - WhatsApp & Mobile (Phone) in 2 rows at bottom right */}
      <aside
        aria-label={t?.quickContact}
        className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px)+var(--consent-height,0px))] right-5 sm:bottom-6 sm:right-6 z-30 transition-[bottom] duration-300 flex flex-col gap-3 items-end pointer-events-auto"
      >
        {/* Row 1: WhatsApp */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t?.whatsAppHelp}
          className="group relative flex items-center justify-center w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[#25D366] text-white shadow-[0_4px_18px_rgba(37,211,102,0.45)] hover:shadow-[0_6px_24px_rgba(37,211,102,0.65)] hover:scale-110 active:scale-95 transition-all duration-300"
        >
          <FaWhatsapp className="w-6 h-6 sm:w-7 sm:h-7 transition-transform duration-300 group-hover:scale-110" />

          {/* Tooltip on desktop */}
          <span className="hidden sm:inline-block pointer-events-none absolute right-full mr-3 whitespace-nowrap px-3 py-1.5 rounded-lg bg-gray-950/90 text-white text-xs font-medium shadow-lg backdrop-blur-md opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 border border-white/10">
            {t?.whatsApp}
          </span>
        </a>

        {/* Row 2: Mobile / Phone Call */}
        <a
          href={phoneHref}
          aria-label={t && `${t.call} ${phone}`}
          className="group relative flex items-center justify-center w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-(--brand-primary) text-white shadow-[0_4px_18px_color-mix(in_srgb,var(--brand-primary)_45%,transparent)] hover:shadow-[0_6px_24px_color-mix(in_srgb,var(--brand-primary)_65%,transparent)] hover:scale-110 active:scale-95 transition-all duration-300"
        >
          <FiPhone className="w-5 h-5 sm:w-6 sm:h-6 transition-transform duration-300 group-hover:scale-110" />

          {/* Tooltip on desktop */}
          <span className="hidden sm:inline-block pointer-events-none absolute right-full mr-3 whitespace-nowrap px-3 py-1.5 rounded-lg bg-gray-950/90 text-white text-xs font-medium shadow-lg backdrop-blur-md opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 border border-white/10">
            {t?.call} {phone}
          </span>
        </a>
      </aside>
    </>
  );
}

