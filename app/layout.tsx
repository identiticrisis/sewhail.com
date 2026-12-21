import type { Metadata } from 'next'
import './globals.css'
import { SiteNav } from './site-nav'

const themeScript = `
  (() => {
    const now = new Date();
    let hour = now.getHours();
    try {
      hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Amsterdam" }).format(now));
    } catch {}
    const automaticTheme = hour >= 7 && hour < 19 ? "light" : "dark";
    const overrideKey = "theme-override";
    let theme = automaticTheme;

    try {
      localStorage.removeItem("theme");

      const savedOverride = localStorage.getItem(overrideKey);
      if (savedOverride) {
        try {
          const override = JSON.parse(savedOverride);
          const isValidTheme = override.theme === "light" || override.theme === "dark";
          const isCurrent = Number(override.expiresAt) > now.getTime();

          if (isValidTheme && isCurrent) {
            theme = override.theme;
          } else {
            localStorage.removeItem(overrideKey);
          }
        } catch {
          localStorage.removeItem(overrideKey);
        }
      }
    } catch {}

    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.evening = String(automaticTheme === "dark");
    const themeColor = document.createElement("meta");
    themeColor.name = "theme-color";
    themeColor.content = theme === "light" ? "#f5ecd9" : "#1a1a18";
    document.head.appendChild(themeColor);
  })();
`;

// Just enough for link previews: a title and the share image.
export const metadata: Metadata = {
  metadataBase: new URL("https://sewhail.com"),
  title: "suhail",
  icons: { icon: "/icon.svg?v=6" },
  openGraph: {
    title: "suhail",
    url: "/",
    type: "website",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "A drawing of a window onto Amsterdam canal houses, above a desk with a lamp and a sleeping cat" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "suhail",
    images: ["/og.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="darkreader-lock" />
        <link rel="preload" href="/fonts/switzer-variable.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <SiteNav />
        {children}
      </body>
    </html>
  )
}
