import type { Metadata } from "next";
import "../styles/game.css";

export const metadata: Metadata = {
  title: "APEX TRANSIT // Zigzag Bus Command Center",
  description:
    "Interactive dark-mode bus travel game and telemetry dashboard with SVG zigzag path navigation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
