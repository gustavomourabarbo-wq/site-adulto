import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Plus_Jakarta_Sans, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { AGE_COOKIE_NAME, getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { AgeGateModal } from "@/components/AgeGateModal";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TRAFFICJUNKY_DELEGATE_CH_CONTENT } from "@/lib/tracking/trafficjunky";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
});

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#000000",
};

export const metadata: Metadata = {
  title: "NOIRVÉ — Streaming Adulto Premium 18+",
  description:
    "Plataforma exclusiva de produções adultas e cinema premium em 4K. Estritamente para maiores de 18 anos.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const ageVerified = cookieStore.get(AGE_COOKIE_NAME)?.value === "true";

  let user = null;
  let categories: Array<{ id: string; name: string; slug: string }> = [];

  try {
    [user, categories] = await Promise.all([
      getCurrentUser(),
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, slug: true },
      }),
    ]);
  } catch {
    // Fallback se DB não responder
  }

  return (
    <html lang="pt-BR" className={`${sans.variable} ${serif.variable}`}>
      <head>
        <meta
          httpEquiv="Delegate-CH"
          content={TRAFFICJUNKY_DELEGATE_CH_CONTENT}
        />
      </head>
      <body className="font-sans antialiased selection:bg-[#ff9000] selection:text-black bg-black text-white">
        <AgeGateModal initialVerified={ageVerified} />
        <Navbar
          user={
            user
              ? {
                  id: user.id,
                  displayName: user.displayName,
                  role: user.role,
                  effectiveTier: user.effectiveTier,
                }
              : null
          }
          categories={categories}
        />
        <main className="min-h-[75vh]">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
