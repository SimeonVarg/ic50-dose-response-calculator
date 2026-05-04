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
      <body className="min-h-screen bg-gray-50 font-sans text-gray-900 antialiased">
        {/* Subtle gradient accent bar at the top */}
        <div className="h-1 w-full gradient-accent" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
