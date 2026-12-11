export const LEGAL_EFFECTIVE_DATE = "2026-12-10";
export const LEGAL_EFFECTIVE_DATE_LABEL = "10 December 2026";

export interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalDocument {
  title: string;
  shortTitle: string;
  path: string;
  description: string;
  intro: string[];
  sections: LegalSection[];
  contactNote: string;
  related: {
    label: string;
    href: string;
  };
}

export const PRIVACY_POLICY: LegalDocument = {
  title: "Privacy Policy",
  shortTitle: "Privacy",
  path: "/privacy-policy",
  description:
    "Learn how Fleet Pune collects, uses, protects and retains personal information across our website, community channels and sports events in Pune.",
  intro: [
    "This Privacy Policy explains how Fleet Pune, a Pune-based sports and social community (“Fleet Pune”, “we”, “us”, or “our”), handles personal information when you use www.fleetpune.in, contact us, join our community channels, or attend our activities.",
    "We are responsible for deciding how personal information collected through Fleet Pune activities is used. By using our website or participating in our activities, you acknowledge the practices described here. Where applicable law requires consent, we will ask for it separately.",
  ],
  sections: [
    {
      id: "scope",
      title: "Scope of this policy",
      paragraphs: [
        "This policy applies to the Fleet Pune website and to information we handle while organising community sessions, managing RSVPs, and communicating with participants.",
        "Instagram, WhatsApp, AroundU, Google Maps, and other third-party services have their own terms and privacy policies. When you use those services, the provider is responsible for the information it processes under its own policy. Event venues and booking partners may also have separate notices.",
      ],
    },
    {
      id: "information-we-collect",
      title: "Information we collect",
      bullets: [
        "Identity and contact details, such as your name, age confirmation, phone number, email address if you provide one, and Instagram or WhatsApp username.",
        "Event and RSVP information, including the session you select, attendance history, booking status, team preferences, and information you choose to share with organisers.",
        "Messages, feedback, reviews, photos, or videos that you send to us, share in a Fleet Pune community channel, or publicly tag us in.",
        "Health, accessibility, or emergency-contact information when you voluntarily provide it so we can support your participation or respond to an emergency.",
        "Payment and booking information for paid events. The Fleet Pune website does not collect or store card numbers, UPI PINs, banking credentials, or similar payment secrets. Payments and refunds are handled by AroundU or the organiser named in the event listing.",
        "Technical information generated when the website is used, such as IP address, browser and device type, pages requested, approximate general location derived from the IP address, referring links, timestamps, and diagnostic logs processed by our hosting providers.",
      ],
      paragraphs: [
        "Please share only information that is necessary for the activity. Do not post passwords, payment credentials, government identification documents, or sensitive personal information in community groups or public messages.",
      ],
    },
    {
      id: "how-information-is-collected",
      title: "How we collect information",
      paragraphs: [
        "We collect information when you message us, join a WhatsApp or Instagram community, submit or confirm an RSVP, book through a linked provider, check in at an event, or communicate with an organiser or volunteer.",
        "Our hosting providers may automatically process technical logs needed to deliver and protect the website. We may also receive information from public posts or tags when you identify Fleet Pune, and from booking or event partners when it is needed to administer a session.",
      ],
    },
    {
      id: "cookies-and-external-content",
      title: "Cookies, analytics, and external content",
      paragraphs: [
        "The website does not currently run first-party advertising cookies or behavioural analytics. Our hosting providers and your browser may use essential technical storage and logs to serve, secure, and troubleshoot the site.",
        "Some photographs and videos are loaded from external media providers such as Unsplash and Mixkit. Loading this content can disclose technical information, including your IP address and browser or device information, to those providers. Links to Instagram, WhatsApp, AroundU, and Google Maps take you to services operated by third parties.",
        "You can control cookies and site storage through your browser settings. Blocking essential storage may affect how some website features work.",
      ],
    },
    {
      id: "how-we-use-information",
      title: "How we use information",
      bullets: [
        "To organise events, manage RSVPs and waitlists, communicate schedules, and coordinate participants, volunteers, venues, and event partners.",
        "To send service updates, cancellation notices, safety information, and responses to your questions.",
        "To support participation, accessibility needs, community safety, and appropriate team or group coordination.",
        "To maintain community standards, investigate complaints, prevent fraud or misuse, and protect participants' rights and safety.",
        "To improve our events, website, and communications using feedback and non-identifying usage information.",
        "To meet legal, regulatory, accounting, insurance, or lawful investigative requirements.",
      ],
      paragraphs: ["We do not sell your personal information."],
    },
    {
      id: "sharing",
      title: "When we share information",
      paragraphs: [
        "We limit sharing to what is reasonably necessary for the relevant purpose. This may include sharing relevant participant or booking details with Fleet Pune organisers and volunteers, event venues and activity partners, and providers that support hosting, communications, registration, or payments.",
        "We may disclose information when required by law, a valid legal process, or a public authority, or when we reasonably believe disclosure is necessary to protect someone's safety, investigate misuse, or enforce our terms.",
        "Community channels are shared spaces. If you join a WhatsApp group, your phone number, display name, profile information, and group messages may be visible to other members and processed by WhatsApp and Meta.",
      ],
    },
    {
      id: "retention",
      title: "How long we keep information",
      paragraphs: [
        "We retain personal information only for as long as reasonably necessary for event administration, participant safety, resolving disputes, and meeting legal or accounting requirements. When information is no longer needed, we delete, anonymise, or securely archive it as permitted by law.",
        "Third-party platforms and venues control their own retention schedules. You can contact us if you want to ask how long a particular Fleet Pune record will be kept.",
      ],
    },
    {
      id: "security",
      title: "How we protect information",
      paragraphs: [
        "We use reasonable technical and organisational safeguards appropriate to a volunteer-run community, such as limiting access to participant information and avoiding unnecessary collection or public disclosure.",
        "No method of transmission or storage is completely secure. If you believe information shared with Fleet Pune has been misused or compromised, contact us promptly. Where required by law, we will notify affected individuals and relevant authorities.",
      ],
    },
    {
      id: "your-rights",
      title: "Your rights and choices",
      paragraphs: [
        "Subject to applicable law and any lawful exceptions, you may ask to access, correct, update, or delete personal information we hold, or ask us to restrict or object to certain processing. Where processing is based on consent, you may withdraw that consent. Withdrawal does not affect processing already carried out lawfully.",
        "To make a request, contact @fleet.pune on Instagram using the link on this page. We may need to verify your identity or request enough detail to locate the relevant record. We will respond within the timelines required by applicable law.",
        "You can also opt out of promotional messages, leave community groups, and manage permissions or content through the relevant platform. Please note that organisers may still need to send essential safety or booking-related messages for an event you have registered for.",
      ],
    },
    {
      id: "children",
      title: "Children and age eligibility",
      paragraphs: [
        "Fleet Pune activities are intended for adults aged 18 and above. We do not knowingly collect personal information from children under 18 through this website.",
        "If you believe a minor has shared personal information with Fleet Pune, ask their parent or legal guardian to contact us so we can review and delete the information where required.",
      ],
    },
    {
      id: "policy-changes",
      title: "Changes to this policy",
      paragraphs: [
        "We may update this Privacy Policy to reflect changes in our activities, technology, or legal requirements. The latest version will be posted on this page with a revised effective date. Where required, we will provide additional notice or seek fresh consent.",
      ],
    },
  ],
  contactNote:
    "For privacy questions, access or deletion requests, or concerns about how information is handled, message @fleet.pune on Instagram. Do not send passwords, payment details, or sensitive identification documents in a public message.",
  related: {
    label: "Read our Terms & Conditions",
    href: "/terms-and-conditions",
  },
};

export const TERMS_AND_CONDITIONS: LegalDocument = {
  title: "Terms & Conditions",
  shortTitle: "Terms",
  path: "/terms-and-conditions",
  description:
    "Read the terms for using Fleet Pune's website, joining community channels and attending sports and social events, including RSVPs, paid bookings, cancellations, safety and participant conduct.",
  intro: [
    "These Terms & Conditions govern your use of www.fleetpune.in and your participation in Fleet Pune community channels, sports sessions, and social activities (“Activities”). Fleet Pune is a Pune-based sports and social community (“Fleet Pune”, “we”, “us”, or “our”).",
    "By using the website, joining a Fleet Pune community channel, or registering for or attending an Activity, you agree to these terms. If you do not agree, do not use the website or participate in the Activity.",
  ],
  sections: [
    {
      id: "about-these-terms",
      title: "About these terms",
      paragraphs: [
        "These terms apply alongside any event-specific rules, venue rules, or booking conditions displayed for a particular Activity. Where event-specific terms conflict with these terms, the event-specific terms apply to that booking to the extent of the conflict.",
        "Third-party platforms and providers, including Instagram, WhatsApp, and AroundU, also apply their own terms to the services they operate. Their terms do not replace your responsibilities as a Fleet Pune participant.",
      ],
    },
    {
      id: "eligibility",
      title: "Eligibility and registration",
      bullets: [
        "You must be at least 18 years old to participate in Fleet Pune Activities.",
        "You must provide accurate registration information and keep organisers informed of changes relevant to your booking or participation.",
        "You must be able to give informed consent and participate in a way that is safe for you and others. Tell an organiser about accessibility or support needs before attending where possible.",
        "You are responsible for meeting any eligibility requirements of a linked booking platform, venue, or event partner.",
      ],
    },
    {
      id: "community-participation",
      title: "Community participation and RSVPs",
      paragraphs: [
        "Fleet Pune Activities are community-run sessions. An RSVP, group membership, or expression of interest does not guarantee a place, a team position, or a specific venue unless the organiser expressly confirms it.",
        "Capacity, formats, teams, schedules, and venues may be adjusted where reasonably necessary. Organisers will communicate confirmed details and material changes through the relevant event listing, Instagram, WhatsApp, AroundU, or the contact details you provided.",
        "Please arrive at the stated time, bring suitable equipment and clothing, and follow check-in instructions. Late arrival may affect your ability to participate safely.",
      ],
    },
    {
      id: "fees-and-payments",
      title: "Event fees, bookings, and payments",
      paragraphs: [
        "Fleet Pune hosts a mix of free and paid Activities. Where a fee applies, the event listing or booking page will state the price, what is included, available slots, payment deadline, and cancellation or refund conditions before you book.",
        "Payments for paid events are processed by AroundU or the organiser named in the event listing. The Fleet Pune website does not take payments or store card or banking credentials. Third-party payment charges and platform terms may apply.",
        "Paid bookings are subject to the applicable event and provider terms. If you do not understand a charge or refund condition, clarify it with the organiser or booking provider before paying.",
      ],
    },
    {
      id: "cancellations-and-changes",
      title: "Cancellations, postponements, and refunds",
      paragraphs: [
        "An Activity may be changed, postponed, combined with another session, or cancelled because of weather, poor air quality, venue availability, safety concerns, regulatory requirements, emergencies, insufficient participation, or other circumstances beyond reasonable control.",
        "Organisers will try to give reasonable notice through the available communication channels. Depending on the circumstances, we may offer an alternative session, credit, or refund in accordance with the event terms, the booking provider's rules, and applicable law.",
        "If you cannot attend, notify the organiser or booking provider as early as possible. Refund eligibility, deadlines, waitlist rules, and no-show consequences will be those disclosed for the event, subject to applicable law.",
      ],
    },
    {
      id: "participant-conduct",
      title: "Participant conduct and community standards",
      bullets: [
        "Treat participants, volunteers, venue staff, and members of the public with respect. Harassment, discrimination, hate speech, threats, intimidation, and unwanted physical contact are not acceptable.",
        "Follow the rules of the sport, venue, and organisers, including safety instructions and decisions made by match officials.",
        "Do not participate while impaired by alcohol or drugs, engage in cheating or dangerous play, damage property, or disrupt an Activity.",
        "Do not make unauthorised commercial offers, collect other participants' information for unrelated purposes, or share private group content without permission.",
        "Respect personal boundaries, consent, and the right of others to participate or leave.",
      ],
      paragraphs: [
        "Organisers may refuse entry, remove a participant, or restrict future participation where reasonably necessary for safety, venue compliance, community standards, or suspected misuse. Any refund will be handled according to the event terms and applicable law.",
      ],
    },
    {
      id: "health-and-safety",
      title: "Health, fitness, and safety",
      paragraphs: [
        "Running, football, cricket, badminton, pickleball, cycling, and other Activities involve physical exertion and risks such as falls, collisions, muscle strain, dehydration, weather exposure, and road or traffic hazards. Participation is voluntary.",
        "You are responsible for deciding whether you are medically fit to take part, warming up appropriately, staying hydrated, using suitable equipment, and following traffic, venue, and safety instructions. Stop participating and seek appropriate help if you feel unwell or unsafe.",
        "Tell an organiser about a relevant medical condition, injury, accessibility need, or emergency contact when necessary for your safety. Organisers are not providing medical advice or continuous medical supervision unless expressly stated for an event.",
        "We will take reasonable care in organising Activities, but we cannot eliminate all risks. Nothing in these terms excludes or limits liability for death or personal injury caused by negligence, fraud, gross negligence, wilful misconduct, or any liability that cannot lawfully be excluded or limited.",
      ],
    },
    {
      id: "belongings-and-media",
      title: "Personal belongings, photos, and videos",
      paragraphs: [
        "You are responsible for looking after your belongings. Organisers and venues are not responsible for loss, theft, or damage except where they are legally responsible.",
        "Fleet Pune may document Activities through photographs or videos. Ask before photographing or recording other participants, and respect anyone who does not want to be included. Do not share identifiable images or private group content in ways that are unlawful, misleading, or harmful.",
        "If you send us content, confirm that you own it or have permission to share it, and that any identifiable people have agreed to the relevant use. Contact us if you have a concern about an image or recording involving you. We will handle the request in accordance with applicable law and platform processes.",
      ],
    },
    {
      id: "intellectual-property",
      title: "Website content and intellectual property",
      paragraphs: [
        "The Fleet Pune name, logo, website design, text, graphics, and other brand materials are protected by applicable intellectual property laws. You may view and share links to the website for personal, non-commercial community purposes, but you must not misrepresent affiliation, alter branding deceptively, or use our materials unlawfully.",
        "Any feedback you voluntarily provide may be used to improve Fleet Pune Activities and communications. We will not publicly attribute your feedback or identifiable content without permission where required.",
      ],
    },
    {
      id: "privacy",
      title: "Privacy and personal information",
      paragraphs: [
        "Our Privacy Policy explains how Fleet Pune handles personal information collected through the website, community channels, bookings, and events. By participating, you acknowledge that relevant information may be shared with organisers, volunteers, venues, and service providers as described in that policy.",
      ],
    },
    {
      id: "third-party-services",
      title: "Third-party services and links",
      paragraphs: [
        "The website and event communications link to third-party services such as Instagram, WhatsApp, AroundU, Google Maps, Unsplash, and Mixkit. We do not control these providers and are not responsible for their availability, content, security, or actions, except where applicable law provides otherwise.",
        "Your bookings, payments, communications, and use of those services are subject to the provider's terms and privacy policy. Review those terms before sharing information or making a payment.",
      ],
    },
    {
      id: "liability",
      title: "Limitation of liability",
      paragraphs: [
        "To the extent permitted by law, Fleet Pune will not be liable for indirect or consequential losses, loss of enjoyment, or losses arising from circumstances beyond our reasonable control. We do not guarantee that every Activity will continue unchanged or that the website will always be uninterrupted or error-free.",
        "Nothing in these terms limits your statutory consumer rights or excludes liability that cannot lawfully be excluded, including the matters described in the Health, fitness, and safety section.",
      ],
    },
    {
      id: "suspension",
      title: "Suspension or restriction of participation",
      paragraphs: [
        "We may suspend or restrict access to the website, community channels, or an Activity where reasonably necessary to address safety risks, fraud, abuse, repeated misconduct, or a breach of these terms or venue rules. Where practical, we will explain the reason and any steps required to resolve it.",
        "Any payment or refund issue arising from a restriction will be handled according to the relevant event terms and applicable law.",
      ],
    },
    {
      id: "changes",
      title: "Changes to these terms",
      paragraphs: [
        "We may update these Terms & Conditions from time to time. The current version will be posted on this page with a revised effective date. Continued use of the website or participation in an Activity after an update means you accept the revised terms, subject to applicable law.",
        "Event-specific changes will be communicated separately and handled under the Cancellations, postponements, and refunds section.",
      ],
    },
    {
      id: "governing-law",
      title: "Governing law and jurisdiction",
      paragraphs: [
        "These terms are governed by the laws of India. Subject to any mandatory rights you may have, disputes relating to these terms or Fleet Pune Activities will be subject to the exclusive jurisdiction of the courts in Pune, Maharashtra, India.",
        "If any provision is found to be unenforceable, the remaining provisions will continue to apply. A delay in enforcing a right does not waive that right.",
      ],
    },
  ],
  contactNote:
    "Questions about these terms, an event booking, or a community concern? Message @fleet.pune on Instagram. For booking or payment issues, also contact the organiser or booking provider named in the event listing.",
  related: {
    label: "Read our Privacy Policy",
    href: "/privacy-policy",
  },
};
