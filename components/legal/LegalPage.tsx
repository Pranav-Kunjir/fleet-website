import Link from "next/link";
import Navbar, { BrandLogo } from "@/components/navbar/Navbar";
import Footer from "@/components/footer/Footer";
import SlideArrowButton from "@/components/ui/SlideArrowButton";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  LEGAL_EFFECTIVE_DATE,
  LEGAL_EFFECTIVE_DATE_LABEL,
  type LegalDocument,
} from "@/app/lib/legal";
import { FLEET_SOCIAL_LINKS, SITE_URL } from "@/app/lib/site";
import { getBreadcrumbSchema } from "@/app/lib/structured-data";

export default function LegalPage({ document }: { document: LegalDocument }) {
  const structuredData = [
    getBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: document.title, path: document.path },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: document.title,
      description: document.description,
      url: `${SITE_URL}${document.path}`,
      inLanguage: "en-IN",
      dateModified: LEGAL_EFFECTIVE_DATE,
      isPartOf: {
        "@id": `${SITE_URL}/#website`,
      },
      about: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
  ];

  return (
    <div className="relative min-h-screen flex flex-col bg-[#0d0a12] text-[#F5F3EF]">
      <JsonLd data={structuredData} />

      <Navbar
        brand={<BrandLogo />}
        items={[
          { label: "HOME", href: "/" },
          { label: "EVENTS", href: "/events" },
          {
            label: "AROUNDU",
            href: FLEET_SOCIAL_LINKS.aroundu,
            external: true,
          },
        ]}
        action={{
          label: "JOIN WHATSAPP",
          href: FLEET_SOCIAL_LINKS.whatsapp,
          showIndicator: true,
          external: true,
        }}
      />

      <main className="relative z-10 flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-28 sm:pt-36 pb-16 sm:pb-24">
        <nav
          aria-label="Breadcrumb"
          className="text-[12px] font-bold uppercase tracking-wider text-white/60 mb-6"
        >
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-[#FF4438]">
              {document.title}
            </li>
          </ol>
        </nav>

        <header className="max-w-[820px] mb-10 sm:mb-14">
          <p className="font-serif text-[22px] sm:text-[28px] leading-tight text-[#FF4438] mb-2">
            Fleet Pune · Legal
          </p>
          <h1 className="font-sans font-black uppercase text-[38px] sm:text-[58px] md:text-[68px] leading-[0.92] tracking-[-0.04em] text-[#F5F3EF] mb-4">
            {document.title}
          </h1>
          <p className="font-sans text-[15px] sm:text-[16.5px] leading-[1.65] text-white/80">
            {document.description}
          </p>
          <p className="text-[12px] font-bold uppercase tracking-wider text-white/50 mt-4">
            Effective and last updated:{" "}
            <time dateTime={LEGAL_EFFECTIVE_DATE}>
              {LEGAL_EFFECTIVE_DATE_LABEL}
            </time>
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <aside className="lg:col-span-4 lg:sticky lg:top-28 order-2 lg:order-1">
            <nav
              aria-label="On this page"
              className="bg-[#16131d] border border-white/10 p-5 sm:p-6"
            >
              <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-[#FF4438] mb-4">
                On this page
              </h2>
              <ol className="flex flex-col gap-2.5 text-[14px] text-white/70">
                {document.sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="leading-snug hover:text-white transition-colors"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article className="lg:col-span-8 order-1 lg:order-2 min-w-0">
            <div className="flex flex-col gap-4 text-[15.5px] sm:text-[16.5px] leading-[1.75] text-white/85 mb-10 sm:mb-12">
              {document.intro.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            <div className="flex flex-col gap-10 sm:gap-12">
              {document.sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  aria-labelledby={`${section.id}-heading`}
                  className="scroll-mt-28"
                >
                  <h2
                    id={`${section.id}-heading`}
                    className="font-sans font-black uppercase text-[20px] sm:text-[25px] leading-tight tracking-[-0.025em] text-[#F5F3EF] mb-3.5"
                  >
                    {section.title}
                  </h2>

                  {section.paragraphs?.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="text-[15px] sm:text-[16px] leading-[1.75] text-white/75 mb-3 last:mb-0"
                    >
                      {paragraph}
                    </p>
                  ))}

                  {section.bullets && (
                    <ul className="list-disc space-y-2.5 pl-5 text-[15px] sm:text-[16px] leading-[1.7] text-white/75 marker:text-[#FF4438]">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="pl-1">
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <section
              aria-labelledby="legal-contact-heading"
              className="bg-[#16131d] border border-white/10 p-5 sm:p-7 mt-12 sm:mt-14"
            >
              <h2
                id="legal-contact-heading"
                className="font-sans font-black uppercase text-[20px] sm:text-[24px] tracking-[-0.025em] text-[#F5F3EF] mb-3"
              >
                Contact Fleet Pune
              </h2>
              <p className="text-[15px] leading-[1.7] text-white/75 mb-5">
                {document.contactNote}
              </p>
              <SlideArrowButton
                label="MESSAGE @FLEET.PUNE"
                href={FLEET_SOCIAL_LINKS.instagram}
                external
                bgColor="#FF4438"
                textColor="#ffffff"
              />
            </section>

            <div className="mt-8 pt-6 border-t border-white/15">
              <Link
                href={document.related.href}
                className="text-[13px] font-extrabold uppercase tracking-wide text-[#FF4438] hover:text-white transition-colors"
              >
                {document.related.label} →
              </Link>
            </div>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
