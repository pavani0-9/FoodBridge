import {
  ArrowDown,
  ArrowRight,
  HeartHandshake,
  Leaf,
  MapPin,
  PackageCheck,
  Sparkles
} from "lucide-react";
import { Link } from "react-router-dom";

const steps = [
  {
    icon: <PackageCheck size={22} />,
    title: "Share what you can",
    description: "Restaurants and neighbors list fresh, extra food in just a few clicks."
  },
  {
    icon: <MapPin size={22} />,
    title: "Find food nearby",
    description: "People who need a meal can discover available food close to them."
  },
  {
    icon: <HeartHandshake size={22} />,
    title: "Make a real difference",
    description: "Every shared meal brings a community closer and keeps good food out of landfill."
  }
];

export default function Home() {
  return (
    <main className="landing-page">
      <section className="home-hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <Sparkles size={15} />
            Good food deserves a good home
          </div>

          <h1>
            Share food.<br />
            <span>Grow kindness.</span>
          </h1>
          <p className="hero-description">
            Turn extra meals into someone&apos;s moment of joy. FoodBridge brings
            neighbors together to share fresh food and reduce waste.
          </p>

          <div className="hero-actions">
            <Link to="/register" className="button-primary">
              Get started <ArrowRight size={17} />
            </Link>
            <a href="#how-it-works" className="button-secondary">
              See how it works <ArrowDown size={16} />
            </a>
          </div>

          <div className="hero-proof">
            <div className="proof-avatars" aria-hidden="true">
              <span>A</span><span>S</span><span>R</span><span>M</span>
            </div>
            <div className="proof-copy">
              <strong>Good things grow together</strong>
              Join local donors and neighbors making a difference.
            </div>
          </div>
        </div>

        <div className="hero-visual" aria-label="Food reaching NGOs and community kitchens">
          <div
            className="hero-image-frame"
            role="img"
            aria-label="Volunteers delivering food boxes to a community organization"
          />
          <div className="floating-note floating-note-top">
            <span className="note-icon"><PackageCheck size={20} /></span>
            <span className="note-text"><strong>Food packed safely</strong>Ready for local kitchens</span>
          </div>
          <div className="floating-note floating-note-bottom">
            <span className="note-icon warm"><HeartHandshake size={20} /></span>
            <span className="note-text"><strong>Delivered with care</strong>NGOs and community kitchens</span>
          </div>
        </div>
      </section>

      <div className="trust-strip">
        <Leaf size={17} />
        Less food waste. More full hearts. A stronger community.
      </div>

      <section className="content-section" id="how-it-works">
        <div className="section-heading">
          <span className="section-kicker">Simple to share</span>
          <h2>Small actions. Lasting impact.</h2>
          <p>
            Whether you have a little extra or need a helping hand, there&apos;s
            a place for you at the table.
          </p>
        </div>

        <div className="steps-grid">
          {steps.map((step, index) => (
            <article className="step-card" key={step.title}>
              <span className="step-icon">{step.icon}</span>
              <span className="step-number">0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="impact-banner">
        <div className="impact-copy">
          <span>Be part of the change</span>
          <h2>There&apos;s always room for one more at the table.</h2>
        </div>
        <div className="impact-stats">
          <div><strong>Share</strong><span>what you have</span></div>
          <div><strong>Find</strong><span>what you need</span></div>
          <div><strong>Care</strong><span>for our planet</span></div>
        </div>
      </section>
    </main>
  );
}
