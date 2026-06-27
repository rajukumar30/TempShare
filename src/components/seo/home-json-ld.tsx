import { EXPIRY_LABEL, MAX_FILE_SIZE } from "@/constants";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export function HomeJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: "en-US",
      },
      {
        "@type": "WebApplication",
        "@id": `${SITE_URL}/#app`,
        name: SITE_NAME,
        url: SITE_URL,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        description: SITE_DESCRIPTION,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        featureList: [
          "Free document share online",
          "No login or registration",
          "Room code file sharing",
          "Text and file upload",
          `Auto-delete after ${EXPIRY_LABEL}`,
          `Up to ${Math.round(MAX_FILE_SIZE / (1024 * 1024))}MB per file`,
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
