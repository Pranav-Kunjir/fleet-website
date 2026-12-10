import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { PRIVACY_POLICY } from "@/app/lib/legal";
import { SITE_NAME, SITE_URL } from "@/app/lib/site";

const pageTitle = "Privacy Policy";
const pageDescription = PRIVACY_POLICY.description;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: PRIVACY_POLICY.path,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: `${SITE_URL}${PRIVACY_POLICY.path}`,
    siteName: SITE_NAME,
    title: `${pageTitle} | ${SITE_NAME}`,
    description: pageDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: `${pageTitle} | ${SITE_NAME}`,
    description: pageDescription,
  },
};

export default function PrivacyPolicyPage() {
  return <LegalPage document={PRIVACY_POLICY} />;
}
