"use client";

import { useSiteText } from "@/components/common/SiteText";
import SitePicture from "@/components/common/SitePicture";
import CookieSettingsLink from "@/components/consent/CookieSettingsLink";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaYoutube,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import {
  FiMapPin,
  FiPhone,
  FiMail,
  FiExternalLink,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import { copyrightLine, type SiteData } from "@/src/web/site";

// #174 (ADR-0029 Q59): the year comes from the visitor's clock, so a page kept in the cache never shows last year.
const noChanges = () => () => {};
const thisYear = () => new Date().getFullYear();

// The names read out come from Site text (REQ-066).
const socialIcons: Record<string, { icon: IconType; label: "instagram" | "youtube" | "linkedin" | "facebook" | "twitter" }> = {
  instagram: { icon: FaInstagram, label: "instagram" },
  youtube: { icon: FaYoutube, label: "youtube" },
  linkedin: { icon: FaLinkedinIn, label: "linkedin" },
  facebook: { icon: FaFacebookF, label: "facebook" },
  twitter: { icon: FaXTwitter, label: "twitter" },
};

interface FooterProps {
  data: SiteData;
}

export default function Footer({ data }: FooterProps) {
  const year = useSyncExternalStore(noChanges, thisYear, () => data.year);
  const t = useSiteText()?.footer;
  const { quickLinks, footerServices: coreServices, legal, phone, phoneHref, email, hours } = data;
  const socialLinks = data.social.filter((link) => socialIcons[link.platform]);

  // ADR-0011: the footer uses the brand colours (R4: its old shades merge into these).
  const backgroundColor = "var(--brand-lines)";
  const ink = "var(--brand-darkBackground)";
  const contactIconColor = ink;
  const contactTextColor = ink;
  const linkColor = ink;
  const columnTitleStyle = { color: "var(--brand-primaryOnLight)" }; // ADR-0026 W14
  const headingStyle = { color: ink };
  const textStyle = { color: ink };
  const linkStyle = { color: ink };
  const contactTextStyle = { color: ink };
  const contactIconStyle = { color: ink };
  const copyrightStyle = { color: ink };
  const socialIconStyle = { color: ink };
  const officeCardStyle = { backgroundColor: "var(--brand-lines)", borderColor: "rgba(0, 0, 0, 0.1)" };

  const dividerBorderColor = "rgba(0, 0, 0, 0.12)";

  return (
    <footer
      style={{
        backgroundColor,
        borderTopColor: dividerBorderColor,
      }}
      className="pt-12 sm:pt-14 md:pt-16 pb-8 sm:pb-10 border-t"
    >
      <div className="site-container">
        {/* Main Grid: Split 2-col on mobile, 4 columns on desktop */}
        <div
          style={{ borderBottomColor: dividerBorderColor }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-8 pb-10 sm:pb-14 border-b"
        >
          {/* Column 1: Brand & Office Location (lg:col-span-5) */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5 sm:space-y-6">
            <div>
              {/* Logo */}
              <Link href="/" className="inline-block mb-3 sm:mb-4">
                {data.footerLogo && (
                  <SitePicture picture={data.footerLogo}
                    sizes="(min-width: 768px) 176px, (min-width: 640px) 144px, 128px"
                    className="h-auto w-32 sm:w-36 md:w-44"
                  />
                )}
              </Link>
              <p
                style={textStyle}
                className="text-xs sm:text-sm font-light leading-relaxed max-w-sm mb-4 sm:mb-6"
              >
                {data.footerText}
              </p>

              {/* Office Location Card */}
              <div
                style={officeCardStyle}
                className="rounded-2xl p-3.5 sm:p-5 max-w-md border transition-colors"
              >
                <div className="flex items-start gap-3 sm:gap-3.5">
                  <div
                    style={{
                      backgroundColor: `color-mix(in srgb, ${contactIconColor} 12%, transparent)`,
                      color: contactIconColor,
                    }}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                  >
                    <FiMapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2
                      style={headingStyle}
                      className="text-xs font-semibold uppercase tracking-wider mb-0.5 sm:mb-1"
                    >
                      {t?.headOffice}
                    </h2>
                    <p
                      style={textStyle}
                      className="text-xs sm:text-sm font-medium leading-snug"
                    >
                      {data.address.firstLine}
                    </p>
                    <p
                      style={textStyle}
                      className="text-xs leading-normal mt-0.5 opacity-90"
                    >
                      {data.address.secondLine}
                    </p>
                    <a
                      href={data.mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: contactIconColor }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium mt-1.5 sm:mt-2 hover:underline group"
                    >
                      <span>{t?.mapLink}</span>
                      <FiExternalLink className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Direct Contact Details */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm font-light pt-1 sm:pt-2">
              <a
                href={phoneHref}
                style={contactTextStyle}
                className="inline-flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <FiPhone style={contactIconStyle} className="w-3.5 h-3.5 shrink-0" />
                <span>{phone}</span>
              </a>
              <span
                style={{ color: contactTextColor, opacity: 0.4 }}
                className="hidden sm:inline"
              >
                •
              </span>
              <a
                href={`mailto:${email}`}
                style={contactTextStyle}
                className="inline-flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <FiMail style={contactIconStyle} className="w-3.5 h-3.5 shrink-0" />
                <span>{email}</span>
              </a>
            </div>
          </div>

          {/* Split View Container: Side-by-side on mobile (grid-cols-2), unnested on desktop (lg:contents) */}
          <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:contents">
            {/* Column 2: Quick Links (lg:col-span-2) */}
            <div className="lg:col-span-2 flex flex-col">
              <h2
                style={columnTitleStyle}
                className="text-xs sm:text-sm md:text-base font-semibold uppercase tracking-wider mb-3 sm:mb-5"
              >
                {t?.quickLinks}
              </h2>
              <ul className="space-y-2 sm:space-y-3">
                {quickLinks.map((link, idx) => (
                  <li key={idx}>
                    <Link
                      href={link.href}
                      style={linkStyle}
                      className="inline-block text-xs sm:text-sm hover:translate-x-1.5 hover:opacity-80 transition-all duration-200 font-light"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Core Services (lg:col-span-3) */}
            <div className="lg:col-span-3 flex flex-col">
              <h2
                style={columnTitleStyle}
                className="text-xs sm:text-sm md:text-base font-semibold uppercase tracking-wider mb-3 sm:mb-5"
              >
                {t?.services}
              </h2>
              <ul className="space-y-2 sm:space-y-3">
                {coreServices.map((service, idx) => (
                  <li key={idx}>
                    <Link
                      href={service.href}
                      style={linkStyle}
                      className="inline-block text-xs sm:text-sm hover:translate-x-1.5 hover:opacity-80 transition-all duration-200 font-light"
                    >
                      {service.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Column 4: Working Hours (hidden on mobile, visible on lg screens) */}
          <div className="hidden lg:flex lg:col-span-2 flex-col justify-between">
            <div>
              <h2
                style={columnTitleStyle}
                className="text-sm sm:text-base font-semibold uppercase tracking-wider mb-5"
              >
                {t?.hours}
              </h2>
              <div className="space-y-2.5 text-xs sm:text-sm font-light mb-6">
                {hours.map((line) => (
                  <div key={line.days}>
                    <p style={headingStyle} className="font-medium">
                      {line.days}:
                    </p>
                    <p style={line.closed ? { ...textStyle, opacity: 0.7 } : textStyle}>{line.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {legal.length > 0 && <div>
              <h2
                style={headingStyle}
                className="text-xs font-semibold uppercase tracking-wider mb-2"
              >
                {t?.legal}
              </h2>
              <div className="flex flex-col space-y-1.5 text-xs font-light">
                {legal.map((link) => (
                  <Link key={link.href} href={link.href} style={linkStyle} className="hover:opacity-80 transition-opacity">
                    {link.name}
                  </Link>
                ))}
              </div>
            </div>}
          </div>
        </div>

        {/* Bottom Section */}
        <div className="pt-6 sm:pt-8 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-5 text-xs sm:text-sm font-light">
          {/* Copyright & Mobile Legal Links */}
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center md:text-left">
            <p style={copyrightStyle} className="text-xs sm:text-sm font-light">
              {copyrightLine(data.copyright, year)}
            </p>
            <CookieSettingsLink style={linkStyle} className="text-xs hover:opacity-80 transition-opacity underline-offset-2 hover:underline" />
            <div className="flex lg:hidden items-center gap-3 text-xs">
              {legal.map((link, index) => (
                <span key={link.href} className="flex items-center gap-3">
                  {index > 0 && <span style={{ color: linkColor, opacity: 0.4 }}>•</span>}
                  <Link href={link.href} style={linkStyle} className="hover:opacity-80 transition-opacity">
                    {link.name}
                  </Link>
                </span>
              ))}
            </div>
          </div>

          {/* Social Links. #245: no links, no "Connect with us" heading on its own. */}
          {socialLinks.length > 0 && (
            <div className="flex items-center gap-4 sm:gap-5">
              <span
                style={socialIconStyle}
                className="hidden sm:inline text-xs font-light"
              >
                {t?.social}
              </span>
              <div className="flex items-center gap-4">
                {socialLinks.map((social, idx) => {
                  const { icon: Icon, label } = socialIcons[social.platform];
                  const isExternal = social.url.startsWith("http");
                  return (
                    <a
                      key={idx}
                      href={social.url}
                      aria-label={t?.[label]}
                      style={socialIconStyle}
                      {...(isExternal
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="hover:opacity-75 transition-all duration-200 transform hover:scale-110"
                    >
                      <Icon className="w-4 h-4 md:w-4.5 md:h-4.5" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
