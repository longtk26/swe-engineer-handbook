import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Source_Serif_4 } from "next/font/google";
import { Suspense } from "react";
import { ThemeMarker } from "@/features/handbook/components/ThemeMarker";
import { SITE_NAME } from "@/features/handbook/components/SiteHeader";
import "./globals.css";

// DESIGN.md Typography: serif titles, plain sans text, mono code from the same family.
const sourceSerif = Source_Serif_4({ variable: "--font-source-serif", subsets: ["latin"], weight: ["600"] });
const plexSans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400"] });

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: "A personal handbook of software engineering concepts, ordered like the roadmap.sh roadmaps.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sourceSerif.variable} ${plexSans.variable} ${plexMono.variable}`}>
      <body className="flex min-h-dvh flex-col">
        {/* Controls that need JavaScript (copy buttons) hide when it is off. */}
        <noscript>
          <style>{".js-only{display:none!important}"}</style>
        </noscript>
        <Suspense fallback={null}>
          <ThemeMarker />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
