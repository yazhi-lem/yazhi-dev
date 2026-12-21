import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./console.css";
import { ConsoleProvider } from "@/components/console/ConsoleContext";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-console-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Yazhi Console — Sovereign AI Infrastructure",
  description:
    "Sovereign developer console for Avai, Guru, Nyaya, and Yazh — gRPC gateway, API keys, playground, and live tiṇai telemetry.",
};

export default function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={plusJakartaSans.variable}>
      <ConsoleProvider>{children}</ConsoleProvider>
    </div>
  );
}
