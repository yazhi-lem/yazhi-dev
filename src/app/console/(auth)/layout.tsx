import { AuthFlowLayout } from "@/components/console/AuthFlowLayout";

export default function ConsoleAuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthFlowLayout>{children}</AuthFlowLayout>;
}
