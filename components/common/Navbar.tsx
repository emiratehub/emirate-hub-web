"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FiMenu, FiX, FiPhone, FiArrowRight } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { NavbarData } from "@/types/common/navbar";

const defaultNavLinks = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Blogs", href: "/blog" },
  { label: "Contact Us", href: "/#contact-us" },
];

// usePathname already re-renders the bar on navigation, so there is nothing to subscribe to.
const noSubscription = () => () => {};

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

const DEFAULT_PHONE = "+971 50 943 2297";
const DEFAULT_WHATSAPP_URL = "https://wa.me/971509432297";
const DEFAULT_LOGO_ALT = "emirate-logo";

const DEFAULT_NAV_BG = "#E2E8F0";
const DEFAULT_NAV_LINK = "#000000";
const DEFAULT_NAV_LINK_ACTIVE = "#C62F34";
const DEFAULT_NAV_PHONE = "#000000";

function isLightColor(hex?: string): boolean {
  if (!hex || !hex.startsWith("#")) return false;
  const clean = hex.replace("#", "");
  if (clean.length < 6) return false;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5;
}

interface NavbarProps {
  data?: NavbarData | null;
}

export default function Navbar({ data }: NavbarProps) {
  const navLinks = data?.navLinks?.length
    ? data.navLinks
      .filter((link) => link.name && link.href)
      .map((link) => ({ label: link.name, href: link.href }))
    : defaultNavLinks;
  const phone = data?.phone || DEFAULT_PHONE;
  const phoneHref = `tel:${phone.replace(/[^\d+]/g, "")}`;
  const whatsappUrl = data?.whatsappUrl || DEFAULT_WHATSAPP_URL;

  const isLightBg = isLightColor(data?.backgroundColor || DEFAULT_NAV_BG);

  const colorVars = {
    "--nav-bg": data?.backgroundColor || DEFAULT_NAV_BG,
    "--nav-link": data?.linkColor || DEFAULT_NAV_LINK,
    "--nav-link-active": data?.activeLinkColor || DEFAULT_NAV_LINK_ACTIVE,
    "--nav-phone": data?.phoneColor || DEFAULT_NAV_PHONE,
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
    pathname === "/" || pathname === "/services" || pathname === "/coming-soon";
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
              ? `bg-(--nav-bg)/85 backdrop-blur-md shadow-lg ${isLightBg ? "border-b border-black/10" : "border-b border-white/10"
              }`
              : `bg-(--nav-bg)/35 backdrop-blur-md ${isLightBg ? "border-b border-black/10" : "border-b border-white/10"
              }`
            }`}
        >
          <div className="site-container">
            <div className="flex h-20 sm:h-22.5 items-center justify-between">
              {/* Logo */}
              <div className="shrink-0 flex items-center">
                <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="inline-flex justify-start items-center">
                  <Image
                    src={data?.logo || "/images/logo.png"}
                    alt={data?.logoAlt || DEFAULT_LOGO_ALT}
                    width={320}
                    height={100}
                    priority
                    className="h-auto w-52 sm:w-60 md:w-60 lg:w-60 xl:w-72 2xl:w-80 max-h-17.5 sm:max-h-18 lg:max-h-15 cursor-pointer object-contain object-left"
                  />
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
                      style={isActive ? { color: "var(--nav-link-active, #C62F34)" } : undefined}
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
                  aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
                  aria-expanded={isMobileMenuOpen}
                  style={{ color: "var(--nav-link)" }}
                  className={`flex items-center justify-center w-10 h-10 rounded-lg ${isLightBg ? "hover:bg-black/5" : "hover:bg-white/10"
                    } transition-colors cursor-pointer`}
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
                className={`lg:hidden bg-(--nav-bg)/95 backdrop-blur-xl ${isLightBg ? "border-t border-black/10" : "border-t border-white/10"
                  } overflow-hidden shadow-2xl`}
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
                        style={isActive ? { color: "var(--nav-link-active, #C62F34)" } : undefined}
                        className={`text-sm font-medium py-2.5 px-3.5 rounded-xl transition-all duration-200 flex items-center justify-between ${isActive
                            ? `font-semibold ${isLightBg ? "bg-black/5" : "bg-white/5"}`
                            : `text-(--nav-link)/85 hover:text-(--nav-link) ${isLightBg ? "hover:bg-black/5" : "hover:bg-white/5"
                            }`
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
        aria-label="Quick contact"
        className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] right-5 sm:bottom-6 sm:right-6 z-30 flex flex-col gap-3 items-end pointer-events-auto"
      >
        {/* Row 1: WhatsApp */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          style={data?.whatsappIconColor ? { backgroundColor: data.whatsappIconColor } : undefined}
          className="group relative flex items-center justify-center w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[#25D366] text-white shadow-[0_4px_18px_rgba(37,211,102,0.45)] hover:shadow-[0_6px_24px_rgba(37,211,102,0.65)] hover:scale-110 active:scale-95 transition-all duration-300"
        >
          <FaWhatsapp className="w-6 h-6 sm:w-7 sm:h-7 transition-transform duration-300 group-hover:scale-110" />

          {/* Tooltip on desktop */}
          <span className="hidden sm:inline-block pointer-events-none absolute right-full mr-3 whitespace-nowrap px-3 py-1.5 rounded-lg bg-gray-950/90 text-white text-xs font-medium shadow-lg backdrop-blur-md opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 border border-white/10">
            WhatsApp
          </span>
        </a>

        {/* Row 2: Mobile / Phone Call */}
        <a
          href={phoneHref}
          aria-label={`Call ${phone}`}
          style={data?.mobileIconColor ? { backgroundColor: data.mobileIconColor } : undefined}
          className="group relative flex items-center justify-center w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[#E02126] text-white shadow-[0_4px_18px_rgba(224,33,38,0.45)] hover:shadow-[0_6px_24px_rgba(224,33,38,0.65)] hover:scale-110 active:scale-95 transition-all duration-300"
        >
          <FiPhone className="w-5 h-5 sm:w-6 sm:h-6 transition-transform duration-300 group-hover:scale-110" />

          {/* Tooltip on desktop */}
          <span className="hidden sm:inline-block pointer-events-none absolute right-full mr-3 whitespace-nowrap px-3 py-1.5 rounded-lg bg-gray-950/90 text-white text-xs font-medium shadow-lg backdrop-blur-md opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 border border-white/10">
            Call {phone}
          </span>
        </a>
      </aside>
    </>
  );
}

