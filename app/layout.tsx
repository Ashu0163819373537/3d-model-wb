import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DREAMFRAME — AI Image Generator",
  description:
    "Dreamframe transforms text prompts into photorealistic art, concept renders, and editorial visuals in seconds.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
