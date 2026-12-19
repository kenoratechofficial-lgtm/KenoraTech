import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { ThemeProvider } from "@/components/theme-provider";
import { ORGANIZATION_ID, PERSON_ID, SITE_URL, WEBSITE_ID, toJsonLd } from "@server/services/leadership";

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: { default: "KenoraTech | Websites, Apps & UI/UX", template: "%s | KenoraTech" },
  description: "KenoraTech builds high-performance websites, web applications, e-commerce experiences, UI/UX systems, and digital products for growing businesses.",
  applicationName: "KenoraTech",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32", type: "image/x-icon" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" }
    ],
    apple: { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" }
  },
  creator: "KenoraTech",
  publisher: "KenoraTech",
  category: "Technology",
  keywords: ["KenoraTech", "website development", "web application development", "e-commerce development", "UI UX design", "digital products", "technology agency India"],
  openGraph: {
    title: "KenoraTech | Websites, Apps & UI/UX",
    description: "KenoraTech builds high-performance websites, web applications, e-commerce experiences, UI/UX systems, and digital products for growing businesses.",
    url: `${SITE_URL}/`,
    siteName: "KenoraTech",
    locale: "en_IN",
    type: "website",
    images: [{ url: "/kenora-tech-logo.png", width: 1254, height: 1254, alt: "KenoraTech" }]
  },
  twitter: { card: "summary_large_image", title: "KenoraTech | Websites, Apps & UI/UX", description: "High-performance websites, web applications, UI/UX systems, and digital products.", images: ["/kenora-tech-logo.png"] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  formatDetection: { email: false, address: false, telephone: false }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: "KenoraTech",
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/kenora-tech-logo.png`,
        email: "kenoratech.in@gmail.com",
        telephone: "+91-7383530982",
        legalForm: "Sole Proprietorship",
        description: "KenoraTech is an independent technology business building software, web and mobile applications, AI initiatives, business automation and digital products.",
        address: { "@type": "PostalAddress", addressLocality: "Valsad", addressRegion: "Gujarat", addressCountry: "IN" },
        founder: { "@id": PERSON_ID },
        employee: { "@id": PERSON_ID }
      },
      { "@type": "WebSite", "@id": WEBSITE_ID, name: "KenoraTech", url: `${SITE_URL}/`, publisher: { "@id": ORGANIZATION_ID }, inLanguage: "en-IN" }
    ]
  };
  return <html lang="en" suppressHydrationWarning><body className="font-sans antialiased" suppressHydrationWarning><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }} /><ThemeProvider attribute="class" defaultTheme="system" enableSystem><AppShell>{children}</AppShell></ThemeProvider></body></html>;
}
