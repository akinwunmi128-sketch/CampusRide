import { DriverGuard } from "@/components/driver-guard";

export default function DriverLayout({ children }: { children: React.ReactNode }) {
  return <DriverGuard>{children}</DriverGuard>;
}
