import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Diet App",
  description: "Track nutrition with confidence",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
