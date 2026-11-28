import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Plus_Jakarta_Sans, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { AGE_COOKIE_NAME, getCurrentUser } from "@/lib/auth/session";
import { AgeGateModal } from "@/components/AgeGateModal";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "NOIRVÉ — Premium Adult Streaming 18+",
  description:
    "International subscription-based adult cinema platform. Strictly for adults 18+.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const ageVerified = cookieStore.get(AGE_COOKIE_NAME)?.value === "true";
  const user = await getCurrentUser();

  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body className="font-sans antialiased selection:bg-rose-600 selection:text-white">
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
        />
        <main className="min-h-[75vh]">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
