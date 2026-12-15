import { REQUEST_WINDOW_MINUTES } from "@/lib/constants";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
  Sparkles,
  SteeringWheel,
  Tricycle,
  Users,
} from "@/components/icons";
import { SiteHeader } from "@/components/marketing/site-header";
import { HeroMap } from "@/components/marketing/hero-map";
import { RequestCard } from "@/components/marketing/request-card";
import { DemandPreview } from "@/components/marketing/demand-preview";
import { Logo } from "@/components/logo";

export default function HomePage() {
  return (
    <main>
      <section className="hero">
        <SiteHeader />
        <div className="hero__glow" aria-hidden="true" />
        <div className="container hero__grid">
          <div className="hero__copy">
            <span className="eyebrow eyebrow--orange">
              <span className="eyebrow__dot" aria-hidden="true" />
              LASU Epe Campus · Live coordination
            </span>
            <h1>
              Smart campus rides.
              <br />
              <em>Strong connections.</em>
            </h1>
            <p className="hero__lead">
              One live network connecting students and tricycle drivers across
              Uphill, Downhill and Agric. See the queue, move to the demand, and
              spend less time waiting.
            </p>
            <ul className="hero__checks">
              <li>
                <Check size={17} /> No account. No phone calls.
              </li>
              <li>
                <Check size={17} /> Real-time demand at all three points.
              </li>
              <li>
                <Check size={17} /> Built for the campus, by Daniel Akinwunmi & Daniel Aledare.
              </li>
            </ul>
            <div className="hero__actions">
              <a href="#request" className="btn btn--primary btn--lg">
                Request a ride
                <ArrowRight size={18} />
              </a>
              <Link href="/driver/login" className="btn btn--ghost-light btn--lg">
                Driver dashboard
                <ArrowUpRight size={17} />
              </Link>
            </div>
            <div className="hero__stats">
              <div>
                <strong>3</strong>
                <span>pickup points</span>
              </div>
              <div>
                <strong>{REQUEST_WINDOW_MINUTES}</strong>
                <span>minutes until expiry</span>
              </div>
              <div>
                <strong>4</strong>
                <span>passengers per reservation</span>
              </div>
              <div>
                <strong>0</strong>
                <span>accounts needed</span>
              </div>
            </div>
          </div>

          <div className="hero__visual">
            <HeroMap />
            <RequestCard />
          </div>
        </div>
      </section>

      <section className="section" id="how-it-works">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">How it works</span>
            <h2>From waiting to moving in three steps.</h2>
            <p>
              CampusRide replaces guesswork and phone calls with a shared,
              real-time view of who is waiting where.
            </p>
          </div>

          <div className="steps">
            <article className="step-card">
              <div className="step-card__top">
                <span className="step-card__number">01</span>
                <span className="step-card__icon">
                  <MapPin size={22} />
                </span>
              </div>
              <h3>Pick your point</h3>
              <p>
                Choose Uphill, Downhill or Agric. One tap sends your request to
                the shared queue — no sign-up, no phone number.
              </p>
              <span className="step-card__foot">
                <Clock size={14} /> Expires in {REQUEST_WINDOW_MINUTES} minutes
              </span>
            </article>

            <article className="step-card">
              <div className="step-card__top">
                <span className="step-card__number">02</span>
                <span className="step-card__icon">
                  <Users size={22} />
                </span>
              </div>
              <h3>Drivers see the demand</h3>
              <p>
                Drivers watch live counts at all three points. When a point has
                four waiting passengers, it becomes a recommendation.
              </p>
              <span className="step-card__foot">
                <Sparkles size={14} /> Recommends at 4 passengers
              </span>
            </article>

            <article className="step-card">
              <div className="step-card__top">
                <span className="step-card__number">03</span>
                <span className="step-card__icon">
                  <Tricycle size={22} />
                </span>
              </div>
              <h3>Track the pickup</h3>
              <p>
                When a driver accepts, four requests are reserved. You will see
                the moment they are assigned and when they are on the way.
              </p>
              <span className="step-card__foot">
                <ShieldCheck size={14} /> No double-booking
              </span>
            </article>
          </div>
        </div>
      </section>

      <section className="section section--navy" id="demand">
        <div className="container demand-layout">
          <div className="demand-copy">
            <span className="eyebrow eyebrow--orange">Live demand</span>
            <h2>See the queue. Move to the need.</h2>
            <p>
              Passenger demand is never even. One point gets crowded while
              drivers wait somewhere else. CampusRide gives every driver the
              same live picture, so tricycles move before the calls start.
            </p>
            <ul className="feature-list feature-list--light">
              <li>
                <span><Check size={14} /></span>
                Actual unassigned request counts at Uphill, Downhill and Agric.
              </li>
              <li>
                <span><Check size={14} /></span>
                Oldest wait time, so the longest queue gets attention first.
              </li>
              <li>
                <span><Check size={14} /></span>
                A recommendation only when a point can fill a four-passenger trip.
              </li>
            </ul>
            <Link href="/driver/login" className="btn btn--primary">
              Open the driver dashboard
              <ArrowRight size={17} />
            </Link>
          </div>
          <div className="demand-visual">
            <DemandPreview />
            <div className="demand-float">
              <span className="demand-float__icon">
                <SteeringWheel size={19} />
              </span>
              <div>
                <strong>One tap to reserve</strong>
                <span>Four passengers, held only for you.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--cream" id="drivers">
        <div className="container split-layout">
          <div className="split-copy">
            <span className="eyebrow">For drivers</span>
            <h2>Your next four passengers, already waiting.</h2>
            <p>
              Stop calling around to find out where the crowd is. Open the
              dashboard, see the demand, and accept the trip that makes sense.
            </p>
            <ul className="feature-list">
              <li>
                <span><Check size={14} /></span>
                Accept or ignore system recommendations. No pressure.
              </li>
              <li>
                <span><Check size={14} /></span>
                Accepted trips reserve four requests so two drivers never take
                the same passengers.
              </li>
              <li>
                <span><Check size={14} /></span>
                Cancel and the passengers return to the queue automatically.
              </li>
              <li>
                <span><Check size={14} /></span>
                Mark yourself on the way so students know you are coming.
              </li>
            </ul>
            <div className="split-actions">
              <Link href="/driver/login" className="btn btn--navy">
                Driver sign in
                <ArrowRight size={17} />
              </Link>
              <span className="split-note">Authorized driver accounts only.</span>
            </div>
          </div>

          <div className="driver-preview" aria-label="Driver dashboard preview">
            <div className="driver-preview__top">
              <div>
                <span className="driver-preview__kicker">Recommendation</span>
                <strong>No live data</strong>
              </div>
              <span className="driver-preview__badge">Preview</span>
            </div>
            <p className="driver-preview__copy">
              The live recommendation appears here once the network is connected.
              Accepting reserves four passengers and holds them for your trip.
            </p>
            <div className="driver-preview__actions">
              <span className="btn btn--primary">Accept trip</span>
              <span className="btn btn--ghost">Ignore</span>
            </div>
            <div className="driver-preview__map">
              <span className="driver-preview__line" aria-hidden="true" />
              <div>
                <span className="driver-preview__dot is-active" />
                <small>Uphill</small>
              </div>
              <div>
                <span className="driver-preview__dot is-hot" />
                <small>Downhill</small>
              </div>
              <div>
                <span className="driver-preview__dot" />
                <small>Agric</small>
              </div>
            </div>
            <div className="driver-preview__foot">
              <span><ShieldCheck size={14} /> 4 requests reserved</span>
              <span>Held for the trip</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="admins">
        <div className="container split-layout split-layout--reverse">
          <div className="admin-preview">
            <div className="admin-preview__head">
              <div>
                <span>Pilot overview</span>
                <strong>Live operations</strong>
              </div>
              <span className="admin-preview__live">Preview</span>
            </div>
            <div className="admin-preview__stats">
              <div><strong>0</strong><span>Waiting</span></div>
              <div><strong>0</strong><span>Reserved</span></div>
              <div><strong>0</strong><span>On the way</span></div>
            </div>
            <div className="admin-preview__table">
              <div className="admin-preview__row admin-preview__row--head">
                <span>Point</span><span>Waiting</span><span>Status</span>
              </div>
              <div className="admin-preview__row">
                <span>Downhill</span><span>0</span><span><i className="dot dot--gray" />No live data</span>
              </div>
              <div className="admin-preview__row">
                <span>Uphill</span><span>0</span><span><i className="dot dot--gray" />No live data</span>
              </div>
              <div className="admin-preview__row">
                <span>Agric</span><span>0</span><span><i className="dot dot--gray" />No live data</span>
              </div>
            </div>
            <div className="admin-preview__foot">
              <LayoutDashboard size={14} /> Built by Daniel Akinwunmi (Frontend) & Daniel Aledare (Backend) ? December 2026
            </div>
          </div>

          <div className="split-copy">
            <span className="eyebrow">For administrators</span>
            <h2>A clear view of the whole network.</h2>
            <p>
              Monitor requests, reservations and driver activity from one place.
              Create driver accounts, deactivate access, and see what happened
              without digging through chat groups.
            </p>
            <ul className="feature-list">
              <li>
                <span><Check size={14} /></span>
                Live queue and assignment monitoring.
              </li>
              <li>
                <span><Check size={14} /></span>
                Driver account management with instant access control.
              </li>
              <li>
                <span><Check size={14} /></span>
                An activity log for requests, pickups, cancellations and admin
                actions.
              </li>
            </ul>
            <div className="split-actions">
              <Link href="/admin/login" className="btn btn--navy">
                Admin sign in
                <ArrowRight size={17} />
              </Link>
              <span className="split-note">Pilot developed by Daniel Akinwunmi (Frontend) and Daniel Aledare (Backend) ? December 2026.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-band__inner">
          <div>
            <span className="eyebrow eyebrow--orange">Ready when you are</span>
            <h2>Less waiting. More moving.</h2>
            <p>
              Join the live campus network and help us make tricycle rides
              predictable for everyone at LASU Epe.
            </p>
          </div>
          <div className="cta-band__actions">
            <a href="#request" className="btn btn--primary btn--lg">
              Request a ride
              <ArrowRight size={18} />
            </a>
            <Link href="/driver/login" className="btn btn--ghost-light btn--lg">
              Driver sign in
            </Link>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container site-footer__grid">
          <div className="site-footer__brand">
            <Logo variant="light" />
            <p>
              A campus transportation communication and coordination system for
              LASU Epe Campus.
            </p>
            <span className="site-footer__status">
              <span aria-hidden="true" /> Built for the LASU Epe pilot
            </span>
          </div>
          <div className="site-footer__col">
            <strong>Students</strong>
            <a href="#request">Request a ride</a>
            <Link href="/status">Request status</Link>
            <a href="#how-it-works">How it works</a>
          </div>
          <div className="site-footer__col">
            <strong>Drivers</strong>
            <Link href="/driver/login">Driver sign in</Link>
            <a href="#demand">Live demand</a>
            <a href="#drivers">Why CampusRide</a>
          </div>
          <div className="site-footer__col">
            <strong>Pilot team</strong>
            <span>Daniel Akinwunmi ? Frontend</span>
            <span>Daniel Aledare ? Backend</span>
            <span>December 2026</span>
            <Link href="/admin/login">Admin sign in</Link>
          </div>
        </div>
        <div className="container site-footer__bottom">
          <span>© {new Date().getFullYear()} CampusRide Network</span>
          <span>Built for the campus community.</span>
        </div>
      </footer>
    </main>
  );
}
