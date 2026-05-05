import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IC50 Dose-Response Calculator",
  description:
    "Upload plate reader CSV data, compute IC50 values via 4PL regression, and visualize dose-response curves.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        {/* Thin teal accent line — clinical, not decorative */}
        <div className="h-[2px] w-full bg-teal-600" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
