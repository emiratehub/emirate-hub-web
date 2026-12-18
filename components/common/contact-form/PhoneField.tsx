"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FiChevronDown, FiSearch } from "react-icons/fi";

import { ALL_COUNTRIES, type CountryOption } from "@/lib/countries";
import type { SiteText } from "@/payload-types";

type Props = {
  value: string;
  onChange: (value: string) => void;
  selected: CountryOption;
  onCountry: (country: CountryOption) => void;
  /** The enquiry form's words, from Site text. */
  t: SiteText["enquiryForm"] | undefined;
};

/** #205: the enquiry form's phone box with its country code picker, moved out of ContactForm. */
export default function PhoneField({ value, onChange, selected, onCountry, t }: Props) {
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const countryDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (countryDropdownRef.current && !countryDropdownRef.current.contains(event.target as Node)) setIsCountryOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const search = countrySearch.toLowerCase();
  const filteredCountries = ALL_COUNTRIES.filter(
    (c) => c.name.toLowerCase().includes(search) || c.dialCode.includes(countrySearch) || c.code.toLowerCase().includes(search),
  );

  return (
    <div
      ref={countryDropdownRef}
      className="relative flex items-center border-b border-gray-300 py-2.5 gap-2.5 focus-within:border-primary transition-colors"
    >
      <button
        type="button"
        onClick={() => {
          setIsCountryOpen((prev) => !prev);
          setCountrySearch("");
        }}
        aria-label={t && `${t.countryCode} ${selected.dialCode}`}
        className="flex items-center gap-1.5 text-sm text-gray-700 hover:text-gray-900 shrink-0 cursor-pointer select-none focus:outline-none pr-1.5 border-r border-gray-200"
      >
        <Image
          // #199 (Q85): our own copy of the flag, so no outside site sees the visitor.
          src={`/flags/${selected.code.toLowerCase()}.png`}
          width={20}
          height={14}
          alt={selected.name}
          className="w-5 h-3.5 object-cover rounded-[2px] shadow-2xs shrink-0"
        />
        <span className="text-xs sm:text-sm font-medium text-gray-700">
          {selected.dialCode}
        </span>
        <FiChevronDown
          className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${
            isCountryOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isCountryOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-68 sm:w-72 bg-white rounded-2xl shadow-xl border border-gray-200/90 z-50 overflow-hidden">
          {/* Search input */}
          <div className="p-2.5 border-b border-gray-100 flex items-center gap-2 bg-gray-50/60">
            <FiSearch className="w-3.5 h-3.5 text-gray-400 shrink-0 ml-1" />
            <input
              type="text"
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder={t?.countrySearch}
              className="w-full text-xs text-gray-700 bg-transparent outline-none placeholder-gray-400"
              autoFocus
            />
          </div>

          {/* Country list */}
          <div className="max-h-52 overflow-y-auto divide-y divide-gray-50">
            {filteredCountries.length > 0 ? (
              filteredCountries.map((country) => {
                const isSelected = country.code === selected.code;
                return (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => {
                      onCountry(country);
                      setIsCountryOpen(false);
                      setCountrySearch("");
                    }}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-primary/8 text-primary font-semibold"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Image
                        // #199 (Q85): our own copy of the flag, so no outside site sees the visitor.
                        src={`/flags/${country.code.toLowerCase()}.png`}
                        width={20}
                        height={14}
                        alt={country.name}
                        className="w-5 h-3.5 object-cover rounded-[2px] shadow-2xs shrink-0"
                      />
                      <span className="truncate">{country.name}</span>
                    </div>
                    <span className="text-xs text-gray-400 font-medium shrink-0">
                      {country.dialCode}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="px-4 py-3 text-xs text-gray-400 text-center">
                {t?.noCountry}
              </div>
            )}
          </div>
        </div>
      )}

      <input
        type="tel"
        placeholder={`${selected.dialCode} 00 000 0000`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full text-sm text-gray-700 outline-none placeholder-gray-400"
      />
    </div>
  );
}
