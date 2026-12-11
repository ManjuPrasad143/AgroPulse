import "~/styles/globals.css";

import { type Metadata } from "next";
import { cookies } from "next/headers";

import { TRPCReactProvider } from "~/trpc/react";
import { LanguageProvider } from "~/providers/language-provider";
import { defaultLocale } from "~/i18n";
import { ServiceWorkerRegistration } from "~/components/service-worker-registration";

export const metadata: Metadata = {
  title: "AgroPulse - Agricultural Marketplace",
  description: "AI-powered agricultural marketplace connecting farmers with buyers",
  manifest: "/manifest.json",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AgroPulse",
  },
  formatDetection: {
    telephone: false,
  },
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
    viewportFit: "cover",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const locale = cookieStore.get("NEXT_LOCALE")?.value || defaultLocale;

  return (
    <html lang={locale}>
      <head>
        <meta name="theme-color" content="#10b981" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="AgroPulse" />
      </head>
      <body>
        <TRPCReactProvider>
          <LanguageProvider>
            <ServiceWorkerRegistration />
            {children}
          </LanguageProvider>
        </TRPCReactProvider>
      </body>
    </html>
  );
}
