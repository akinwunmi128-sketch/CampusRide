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
      <span className="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path
            d="M7 23c0-6 4-8 9-8s9-2 9-8"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="7" cy="23" r="3.2" fill="currentColor" />
          <circle cx="25" cy="7" r="3.2" fill="currentColor" opacity=".55" />
          <path
            d="M15 12.5h4.5M19.5 12.5l2.5 4"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="brand__text">
        <strong>CampusRide</strong>
        <small>NETWORK</small>
      </span>
    </Link>
  );
}
