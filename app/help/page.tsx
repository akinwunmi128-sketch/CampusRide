import Link from "next/link";
import { StudentHeader } from "@/components/app-header";
import {
  ArrowRight,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tricycle,
  Users,
} from "@/components/icons";
import { PICKUP_POINTS, RECOMMENDATION_THRESHOLD, DEVICE_COOLDOWN_MINUTES, REQUEST_WINDOW_MINUTES } from "@/lib/constants";

export const metadata = {
  title: "How CampusRide works — CampusRide Network",
};

export default function HelpPage() {
  return (
    <div className="app-shell">
      <StudentHeader />
      <main className="container help-page">
        <div className="help-layout">
          <nav className="help-nav" aria-label="Help sections">
            <a href="#request">Requesting a ride</a>
            <a href="#points">Pickup points</a>
            <a href="#drivers">How drivers see you</a>
            <a href="#rules">Fair-use rules</a>
            <a href="#privacy">Privacy</a>
          </nav>

          <div className="help-body">
            <div>
              <span className="eyebrow">Student help</span>
              <h1>Campus rides, without the guesswork.</h1>
              <p style={{ marginTop: 14 }}>
                CampusRide is a live coordination layer for tricycle rides across
                LASU Epe Campus. You do not create an account. You pick a point,
                send one request, and watch it move from waiting to picked up.
              </p>
            </div>

            <section id="request">
              <h2>Requesting a ride</h2>
              <p>
                Choose where you are waiting and confirm. Your request appears in
                the shared queue immediately, and drivers watching the network can
                see the demand at your point.
              </p>
              <ul className="help-list">
                <li>
                  <Clock size={16} />
                  Waiting and reserved requests expire {REQUEST_WINDOW_MINUTES} minutes after submission.
                  You can request again {DEVICE_COOLDOWN_MINUTES} minutes after submission.
                </li>
                <li>
                  <ShieldCheck size={16} />
                  Only one active request is allowed per device.
                </li>
                <li>
                  <Tricycle size={16} />
                  When a driver accepts, {RECOMMENDATION_THRESHOLD} requests at your
                  point are reserved together for that trip.
                </li>
              </ul>
              <div className="help-callout" style={{ marginTop: 18 }}>
                <MapPin size={18} />
                <div>
                  <strong>Keep your status page open</strong>
                  <span>
                    Updates are live. If you close the page, your request still
                    stands — reopen it from the home page.
                  </span>
                </div>
              </div>
            </section>

            <section id="points">
              <h2>The three pickup points</h2>
              <p>
                Demand is tracked separately at each point so drivers can move to
                the longest queue instead of guessing.
              </p>
              <ul className="help-list">
                {PICKUP_POINTS.map((point) => (
                  <li key={point.id}>
                    <MapPin size={16} />
                    <span>
                      <strong>{point.name}</strong> — {point.blurb}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section id="drivers">
              <h2>How drivers see you</h2>
              <p>
                Drivers see counts, not identities. They do not see your name,
                phone number, or account — because there is no account. A point
                becomes a recommendation when it has at least{" "}
                {RECOMMENDATION_THRESHOLD} waiting passengers, which is enough to
                fill a tricycle.
              </p>
              <ul className="help-list">
                <li>
                  <Users size={16} />
                  A driver accepting reserves the {RECOMMENDATION_THRESHOLD} oldest
                  requests at that point.
                </li>
                <li>
                  <Sparkles size={16} />
                  Once reserved, the driver marks themselves on the way and your
                  status page updates.
                </li>
                <li>
                  <Tricycle size={16} />
                  Pickup is confirmed by the driver after you board. That closes the
                  trip for everyone reserved.
                </li>
              </ul>
            </section>

            <section id="rules">
              <h2>Fair-use rules</h2>
              <ul className="help-list">
                <li>
                  <Clock size={16} />
                  One request per device every {DEVICE_COOLDOWN_MINUTES} minutes,
                  counted from submission — even if you are picked up early.
                </li>
                <li>
                  <ShieldCheck size={16} />
                  Requests are not transferable. Request only for yourself.
                </li>
                <li>
                  <Sparkles size={16} />
                  If a driver cancels, reserved requests return to the queue and
                  keep their original place and expiry time.
                </li>
              </ul>
            </section>

            <section id="privacy">
              <h2>Privacy</h2>
              <p>
                This pilot stores anonymous requests on the server, tied to an
                httpOnly device cookie. Your browser keeps only a small receipt —
                the pickup point, request reference and expiry time — so the
                status page can reopen quickly. No name, phone number, or account
                is collected from students.
              </p>
              <p>
                Clearing your browser storage hides that receipt, but the request
                remains valid until it expires. Driver and administrator accounts
                are managed by the Daniel Akinwunmi & Daniel Aledare team for the duration of the
                pilot.
              </p>
              <Link href="/" className="btn btn--navy" style={{ marginTop: 18 }}>
                Back to requesting a ride
                <ArrowRight size={16} />
              </Link>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
