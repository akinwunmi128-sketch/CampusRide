import Link from "next/link";
import { Logo } from "@/components/logo";
import { ArrowRight, MapPin } from "@/components/icons";

export default function NotFound() {
  return (
    <main className="notfound">
      <Logo />
      <span className="eyebrow" style={{ marginTop: 18 }}>
        <MapPin size={13} /> Off the route
      </span>
      <h1>This stop doesn&apos;t exist.</h1>
      <p>
        The page you were looking for is not part of the CampusRide network. Head
        back to the pickup points and try again.
      </p>
      <div className="notfound__actions">
        <Link href="/" className="btn btn--navy">
          Student home
          <ArrowRight size={16} />
        </Link>
        <Link href="/driver/login" className="btn btn--ghost">
          Driver sign in
        </Link>
        <Link href="/admin/login" className="btn btn--ghost">
          Admin sign in
        </Link>
      </div>
    </main>
  );
}
