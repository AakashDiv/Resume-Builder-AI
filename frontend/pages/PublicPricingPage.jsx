import { useNavigate } from "react-router-dom";
import { isAuthenticated } from "../services/authStorage.js";
import { PRO_PRICE, freeFeatures, proFeatures } from "../data/plans.js";
import "./PublicPricingPage.css";

const faqs = [
  { q: "Is the free plan really free?", a: "Yes, and no card is needed. Resume building, all templates and PDF downloads have no limit. ATS score checks, AI improvements and job searches have the limits shown above." },
  { q: "When do the limits start again?", a: "Daily limits start again at midnight India time and monthly limits on the 1st. Repeating a job search that is already saved does not use up your search." },
  { q: "Does a high ATS score guarantee an interview?", a: "No. The score is our estimate of how well your resume matches a job description. Use it to find gaps, and only add skills you really have." },
  { q: "Does Auto-apply submit applications for me?", a: "Not yet. You can prepare a tailored resume and cover letter, apply on the job site yourself and keep track of it here." },
  { q: "How do I get Pro?", a: "Online payment is still being set up. Your current plan is shown on the Subscription page after you log in." }
];

export default function PublicPricingPage() {
  const navigate = useNavigate();
  const authed   = isAuthenticated();

  function handlePro() {
    navigate(authed ? "/app/subscription" : "/login");
  }

  return (
    <div className="pricing-page">

      <section className="pricing-hero">
        <p className="pricing-eyebrow">Pricing</p>
        <h1>Simple, <span>honest pricing</span></h1>
        <p className="pricing-intro">Start free and build your resume today. Move to Pro when you need higher limits, tailored resumes and cover letters.</p>
      </section>

      <section className="pricing-plans">
        <div className="pricing-grid">

          <div className="plan">
            <p className="plan-name">FREE</p>
            <div className="plan-price"><strong>₹0</strong><span>/month</span></div>
            <p className="plan-note">No credit card. No expiry. Always free.</p>
            <FeatureList features={freeFeatures} />
            <button onClick={() => navigate("/builder")} className="btn-outline">Start Building Free</button>
          </div>

          <div className="plan is-pro">
            <div className="plan-badge">RECOMMENDED</div>
            <p className="plan-name">PRO</p>
            <div className="plan-price"><strong>{PRO_PRICE}</strong><span>/month</span></div>
            <p className="plan-note">For an active job search.</p>
            <FeatureList features={proFeatures} />
            <button onClick={handlePro} className="btn-cta">{authed ? "Upgrade to Pro →" : `Get Pro — ${PRO_PRICE}/mo →`}</button>
            <p className="plan-foot">Online payment is being set up</p>
          </div>
        </div>
      </section>

      <section className="pricing-faq">
        <h2>Frequently asked questions</h2>
        {faqs.map((faq) => (
          <article key={faq.q}>
            <h3>{faq.q}</h3>
            <p>{faq.a}</p>
          </article>
        ))}
      </section>

    </div>
  );
}

function FeatureList({ features }) {
  return (
    <ul>
      {features.map((feature) => (
        <li key={feature.text} className={feature.yes ? "" : "is-missing"}>
          <i aria-hidden="true">{feature.yes ? "✓" : "✕"}</i>
          {feature.text}
          {feature.yes ? null : <span className="sr-only"> (not included)</span>}
        </li>
      ))}
    </ul>
  );
}
