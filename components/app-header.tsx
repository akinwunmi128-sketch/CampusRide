import { DEVICE_COOLDOWN_MINUTES } from "@/lib/request-window";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ArrowRight, ShieldCheck, User } from "@/components/icons";

export function StudentHeader() {
  return (
    <header className="app-header">
      <div className="container app-header__inner">
        <Logo />
        <div className="app-header__right">
          <span className="app-header__role">
            <User size={14} /> Student
          </span>
          <Link href="/help" className="app-header__link">
            Help
          </Link>
        </div>
      </div>
    </header>
  );
}

export function AppFooterNote() {
  return (
    <div className="app-footnote">
      <ShieldCheck size={14} />
      <span>No account or phone number needed. One request per device every {DEVICE_COOLDOWN_MINUTES} minutes.</span>
      <Link href="/help">
        How it works <ArrowRight size={13} />
      </Link>
    </div>
  );
}
