import Image from "next/image";
import Link from "next/link";

export function Logo({
  variant = "dark",
  href = "/",
}: {
  variant?: "dark" | "light";
  href?: string;
}) {
  return (
    <Link href={href} className={`brand brand--${variant}`} aria-label="CampusRide Network home">
      <Image className="brand__mark" src="/tricycle.svg" alt="" width={49} height={35} unoptimized />
      <span className="brand__text">
        <strong>CampusRide</strong>
        <small>NETWORK</small>
      </span>
    </Link>
  );
}
