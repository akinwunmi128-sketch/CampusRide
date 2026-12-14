import Link from "next/link";
import { Logo } from "@/components/logo";
import { ArrowRight } from "@/components/icons";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Logo variant="light" />

        <nav className="site-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#demand">Live demand</a>
          <a href="#drivers">For drivers</a>
          <a href="#admins">For admins</a>
        </nav>

        <div className="site-header__actions">
          <Link href="/driver/login" className="btn btn--ghost-light btn--sm">
            Driver sign in
          </Link>
          <a href="#request" className="btn btn--primary btn--sm site-header__cta">
            Request a ride
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </header>
  );
}
