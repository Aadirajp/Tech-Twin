import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://techtwin-adypu.vercel.app"),
  title: "TechTwin — Find Your Batch Tech Twin",
  description:
    "Verify your @adypu.edu.in email, lock your Twin Code, chat privately, and discover your Tech Twin.",
  openGraph: {
    title: "TechTwin — Find Your Batch Tech Twin",
    description:
      "Verify your @adypu.edu.in email, lock your Twin Code, chat privately, and discover your Tech Twin.",
    url: "https://techtwin-adypu.vercel.app",
    siteName: "TechTwin",
    images: [{ url: "/logo.jpg", width: 1024, height: 1024, alt: "TechTwin Logo" }],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "TechTwin — Find Your Batch Tech Twin",
    description:
      "Verify your @adypu.edu.in email, lock your Twin Code, and chat privately with your Tech Twin.",
    images: ["/logo.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${spaceGrotesk.variable}`}>
      <body className="font-sans antialiased bg-[#07070c] text-[#f4f6fc] selection:bg-[#7aa2ff]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
