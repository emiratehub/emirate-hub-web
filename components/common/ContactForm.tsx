"use client";

import { Suspense, useState } from "react";
import { FiArrowRight, FiCheckCircle, FiAlertCircle } from "react-icons/fi";

import { useSiteText } from "@/components/common/SiteText";
import { SelectOption } from "@/types/common/contactForm";
import { ALL_COUNTRIES, CountryOption } from "@/lib/countries";
import { LeadError, submitContactLead } from "@/lib/api/leads";

import PhoneField from "./contact-form/PhoneField";
import { serviceForLead } from "./contact-form/service-choice";
import ServiceFromAddress from "./contact-form/ServiceFromAddress";
import { useServiceChoice } from "./contact-form/useServiceChoice";

interface ContactFormProps {
  subtitle?: string;
  className?: string;
  serviceOptions: SelectOption[];
}

const EMPTY = { name: "", email: "", phone: "", request: "", consentData: false };

// #205: the service list and the phone box live in ./contact-form.
export default function ContactForm({
  subtitle,
  className = "",
  serviceOptions,
}: ContactFormProps) {
  const t = useSiteText()?.enquiryForm;
  const otherLabel = t?.otherBusiness ?? "";
  const [formData, setFormData] = useState(EMPTY);
  const { options: allOptions, chosen, setChosen, choose } = useServiceChoice(serviceOptions, otherLabel);
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(ALL_COUNTRIES[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);
    setIsSubmitting(true);

    try {
      const { service: resolvedService, slug: resolvedSlug } = serviceForLead(chosen, allOptions);

      const rawPhone = formData.phone.trim();
      const formattedPhone = rawPhone
        ? rawPhone.startsWith("+")
          ? rawPhone
          : `${selectedCountry.dialCode} ${rawPhone}`
        : undefined;

      await submitContactLead({
        name: formData.name.trim(),
        email: formData.email.trim(),
        ...(formattedPhone && { phone: formattedPhone }),
        service: resolvedService,
        serviceSlug: resolvedSlug,
        slug: resolvedSlug,
        ...(formData.request.trim() && { message: formData.request.trim() }),
      });

      setSubmitSuccess(t?.success ?? "");
      setFormData(EMPTY);
      setChosen("");
    } catch (err) {
      // #198 (Q81): only Site text's words for the reason, never the CRM's own message.
      const problem = err instanceof LeadError ? err.problem : "failed";
      setSubmitError((problem === "failed" ? t?.failed : t?.problems?.[problem]) ?? "");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`flex flex-col justify-between ${className}`}>
      <Suspense fallback={null}>
        <ServiceFromAddress onSelectService={choose} />
      </Suspense>
      <div>
        {(subtitle ?? t?.intro) && (
          <p className="text-xs md:text-sm text-gray-500 mb-6 leading-relaxed">
            {subtitle ?? t?.intro}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Business Activity / Service Dropdown */}
          <div>
            <select
              value={chosen}
              onChange={(e) => setChosen(e.target.value)}
              aria-label={t?.service}
              className="w-full border-b border-gray-300 py-2.5 text-sm text-gray-700 bg-transparent outline-none focus:border-primary cursor-pointer whitespace-nowrap truncate block"
              required
            >
              <option value="" className="whitespace-nowrap">
                {t?.chooseService}
              </option>
              {allOptions.map((option: SelectOption) => {
                const optKey = option.slug || option.value;
                return (
                  <option
                    key={optKey}
                    value={optKey}
                    className="whitespace-nowrap"
                  >
                    {option.label}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Full Name */}
          <div>
            <input
              type="text"
              placeholder={t?.name}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full border-b border-gray-300 py-2.5 text-sm text-gray-700 outline-none focus:border-primary placeholder-gray-400"
              required
            />
          </div>

          {/* Email Address */}
          <div>
            <input
              type="email"
              placeholder={t?.email}
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full border-b border-gray-300 py-2.5 text-sm text-gray-700 outline-none focus:border-primary placeholder-gray-400"
              required
            />
          </div>

          {/* Phone Number with Interactive Country Selector */}
          <PhoneField
            value={formData.phone}
            onChange={(phone) => setFormData({ ...formData, phone })}
            selected={selectedCountry}
            onCountry={setSelectedCountry}
            t={t}
          />

          {/* Your Request */}
          <div>
            <input
              type="text"
              placeholder={t?.request}
              value={formData.request}
              onChange={(e) => setFormData({ ...formData, request: e.target.value })}
              className="w-full border-b border-gray-300 py-2.5 text-sm text-gray-700 outline-none focus:border-primary placeholder-gray-400"
            />
          </div>

          {/* Consent Checkbox */}
          <div className="pt-2">
            <label className="flex items-start gap-2.5 text-xs text-gray-500 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.consentData}
                onChange={(e) => setFormData({ ...formData, consentData: e.target.checked })}
                className="mt-0.5 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
                required
              />
              <span>
                {t?.notRobot}
              </span>
            </label>
          </div>

          {/* Status Messages */}
          {submitSuccess && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm">
              <FiCheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{submitSuccess}</span>
            </div>
          )}

          {submitError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
              <FiAlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 bg-primary hover:bg-[color-mix(in_srgb,_var(--brand-primary)_88%,_black)] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm tracking-wide rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-md active:scale-[0.99]"
            >
              <span>{isSubmitting ? t?.submitting : t?.submit}</span>
              <FiArrowRight className="w-5 h-5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

