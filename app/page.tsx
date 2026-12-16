import { REQUEST_WINDOW_MINUTES } from "@/lib/constants";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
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
              One live network for students catching rides across Uphill,
              Downhill and Agric. See the queue, pick your point, and spend less
              time waiting.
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
                <span>students per ride</span>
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
              <h3>See where the crowd is</h3>
              <p>
                Check live counts at all three points before you request. When a
                point has four waiting students, it becomes a recommended pickup.
              </p>
              <span className="step-card__foot">
                <Sparkles size={14} /> Ride forms at 4 students
              </span>
            </article>

            <article className="step-card">
              <div className="step-card__top">
                <span className="step-card__number">03</span>
                <span className="step-card__icon">
                  <Tricycle size={22} />
                </span>
              </div>
              <h3>Track your pickup</h3>
              <p>
                When a trip is assigned, your request is reserved. You will see
                the pickup point and an update when the ride is on the way.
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
            <h2>See the queue. Pick your point.</h2>
            <p>
              Passenger demand is never even. One point gets crowded while
              another is quiet. CampusRide gives every student the same live
              picture, so you can pick the point with a moving queue.
            </p>
            <ul className="feature-list feature-list--light">
              <li>
                <span><Check size={14} /></span>
                Live waiting counts at Uphill, Downhill and Agric.
              </li>
              <li>
                <span><Check size={14} /></span>
                Oldest wait time, so you know which queue has been waiting.
              </li>
              <li>
                <span><Check size={14} /></span>
                A ride forms when a point has four students waiting.
              </li>
            </ul>
            <a href="#request" className="btn btn--primary">
              Request a ride from a busy point
              <ArrowRight size={17} />
            </a>
          </div>
          <div className="demand-visual">
            <DemandPreview />
            <div className="demand-float">
              <span className="demand-float__icon">
                <Check size={19} />
              </span>
              <div>
                <strong>Four students per trip</strong>
                <span>One request reserves your spot.</span>
              </div>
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
            <strong>Pilot team</strong>
            <span>Daniel Akinwunmi &amp; Daniel Aledare</span>
            <span>December 2026</span>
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
