import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import {
  CONTACT_COPY,
  CONTACT_INFO,
  ContactFormValues,
  ContactInfoId,
  validateContactForm,
} from '../utils/heroLogic';

const CONTACT_ICONS: Record<ContactInfoId, typeof Mail> = {
  email: Mail,
  phone: Phone,
  location: MapPin,
};

const INITIAL_VALUES: ContactFormValues = {
  fullName: '',
  email: '',
  subject: '',
  message: '',
};

export function ContactSection() {
  const [values, setValues] = useState<ContactFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ContactFormValues, string>>
  >({});
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateContactForm(values);
    setErrors(validation.errors);
    if (!validation.valid) {
      return;
    }
    setSubmittedName(values.fullName.trim());
    setValues(INITIAL_VALUES);
  };

  return (
    <section
      id="contact-us"
      aria-labelledby="contact-heading"
      className="scroll-mt-[72px] border-t border-slate-200 bg-[#F8FAFC] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="max-w-[580px]">
          <h2
            id="contact-heading"
            className="font-display text-[clamp(1.85rem,3vw,2.5rem)] font-bold leading-[1.14] tracking-[-0.028em] text-[#0B1F3A] [text-wrap:balance]"
          >
            {CONTACT_COPY.heading}
          </h2>
          <p className="mt-3 text-[16px] leading-[1.6] text-slate-600 sm:text-[17px]">
            {CONTACT_COPY.subtitle}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Contact Information Cards */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {CONTACT_INFO.map((item) => {
              const Icon = CONTACT_ICONS[item.id];
              return (
                <article
                  key={item.id}
                  className="flex items-start gap-4 rounded-lg border border-slate-200 bg-white p-6"
                >
                  <Icon
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#0B1F3A]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-[15px] font-semibold text-[#0B1F3A]">
                      {item.label}
                    </h3>
                    <p className="mt-1 text-[15px] font-medium text-slate-800 break-words">
                      {item.value}
                    </p>
                    <p className="mt-1 text-[13px] text-slate-500">
                      {item.note}
                    </p>
                  </div>
                </article>
              );
            })}

            <p className="pt-1 text-[12.5px] text-slate-500">
              {CONTACT_COPY.placeholderNote}
            </p>
          </div>

          {/* Contact Form */}
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-[0_12px_32px_-22px_rgba(11,31,58,0.16)] sm:p-8 lg:col-span-7">
            {submittedName ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center py-8 text-center">
                <CheckCircle2
                  className="h-11 w-11 text-[#047857]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <h3 className="mt-4 font-display text-xl font-semibold text-[#0B1F3A]">
                  Message Received
                </h3>
                <p className="mt-2 max-w-[44ch] text-[15px] leading-relaxed text-slate-600">
                  Thank you, {submittedName}. Your message was validated in this preview—live email delivery is not connected yet.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedName(null)}
                  className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-[14.5px] font-semibold text-[#0B1F3A] transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-full-name"
                      className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                    >
                      Full Name
                    </label>
                    <input
                      id="contact-full-name"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      value={values.fullName}
                      onChange={(event) => {
                        setValues((prev) => ({
                          ...prev,
                          fullName: event.target.value,
                        }));
                        if (errors.fullName) {
                          setErrors((prev) => ({ ...prev, fullName: undefined }));
                        }
                      }}
                      placeholder="Your full name"
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={
                        errors.fullName ? 'contact-full-name-error' : undefined
                      }
                      className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                    />
                    {errors.fullName && (
                      <p
                        id="contact-full-name-error"
                        className="mt-1.5 text-[13px] font-medium text-red-700"
                      >
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={values.email}
                      onChange={(event) => {
                        setValues((prev) => ({
                          ...prev,
                          email: event.target.value,
                        }));
                        if (errors.email) {
                          setErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      placeholder="you@station.com"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={
                        errors.email ? 'contact-email-error' : undefined
                      }
                      className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                    />
                    {errors.email && (
                      <p
                        id="contact-email-error"
                        className="mt-1.5 text-[13px] font-medium text-red-700"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    value={values.subject}
                    onChange={(event) => {
                      setValues((prev) => ({
                        ...prev,
                        subject: event.target.value,
                      }));
                      if (errors.subject) {
                        setErrors((prev) => ({ ...prev, subject: undefined }));
                      }
                    }}
                    placeholder="How can we help your station?"
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={
                      errors.subject ? 'contact-subject-error' : undefined
                    }
                    className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                  />
                  {errors.subject && (
                    <p
                      id="contact-subject-error"
                      className="mt-1.5 text-[13px] font-medium text-red-700"
                    >
                      {errors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    value={values.message}
                    onChange={(event) => {
                      setValues((prev) => ({
                        ...prev,
                        message: event.target.value,
                      }));
                      if (errors.message) {
                        setErrors((prev) => ({ ...prev, message: undefined }));
                      }
                    }}
                    placeholder="Tell us about your petrol pump and what you want to manage..."
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? 'contact-message-error' : undefined
                    }
                    className="w-full resize-y rounded-md border border-slate-300 bg-white px-3.5 py-3 text-[14.5px] leading-relaxed text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                  />
                  {errors.message && (
                    <p
                      id="contact-message-error"
                      className="mt-1.5 text-[13px] font-medium text-red-700"
                    >
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <button
                    type="submit"
                    className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-md bg-[#047857] px-6 py-2.5 text-[15px] font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#065f46] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                  >
                    {CONTACT_COPY.submitLabel}
                  </button>

                  <p className="text-[12.5px] text-slate-500">
                    Preview form — messages are validated locally only.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
