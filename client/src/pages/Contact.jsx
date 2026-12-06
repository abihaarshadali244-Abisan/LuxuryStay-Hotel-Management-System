import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal";
import Hero from "../components/Hero";
import { Banner } from "../components/ui";
import { api } from "../api";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Name, email and message are required.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await api("/contacts", {
        method: "POST",
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
        },
      });
      setSent(true);
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setError(err.message || "Message send nahi ho paya.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Hero />

      <section className="section" style={{ paddingTop: 0, paddingBottom: 40 }}>
        <div className="container">
          <Reveal>
            <span className="eyebrow">Contact</span>
            <h1 className="display" style={{ maxWidth: "20ch" }}>
              We reply <em className="gradient-text">within one hour</em>.
            </h1>
            <p className="lead" style={{ marginTop: 16, maxWidth: "62ch" }}>
              Reservations, concierge requests or anything else — send a message and the desk will get
              back to you, day or night.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container grid-2 grid-2--even">
          <Reveal>
            <div className="panel">
              <div className="panel__head">
                <div>
                  <h3>Send a message</h3>
                  <small>We read every one</small>
                </div>
              </div>

              {sent ? (
                <Banner>
                  Thanks, {form.name}. Your message has been sent — we will reply to {form.email} shortly.
                </Banner>
              ) : null}
              {error ? <div style={{ marginBottom: 14 }}><Banner tone="bad">{error}</Banner></div> : null}

              <form className="auth__form" style={{ width: "100%", marginTop: 0 }} onSubmit={submit}>
                <div className="field">
                  <label htmlFor="contactName">Name</label>
                  <input
                    id="contactName"
                    className="input"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    placeholder="Your name"
                  />
                </div>
                <div className="field">
                  <label htmlFor="contactEmail">Email</label>
                  <input
                    id="contactEmail"
                    className="input"
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="field">
                  <label htmlFor="contactSubject">Subject</label>
                  <input
                    id="contactSubject"
                    className="input"
                    value={form.subject}
                    onChange={(event) => setForm({ ...form, subject: event.target.value })}
                    placeholder="Reservations, concierge, feedback…"
                  />
                </div>
                <div className="field">
                  <label htmlFor="contactMessage">Message</label>
                  <textarea
                    id="contactMessage"
                    className="textarea"
                    rows="4"
                    value={form.message}
                    onChange={(event) => setForm({ ...form, message: event.target.value })}
                    placeholder="How can we help?"
                  />
                </div>
                <button type="submit" className="btn" disabled={submitting}>
                  {submitting ? "Sending…" : "Send message"}
                </button>
              </form>
            </div>
          </Reveal>

          <Reveal delay={90}>
            <div className="panel">
              <div className="panel__head">
                <div>
                  <h3>Reach us directly</h3>
                  <small>24 hours, every day</small>
                </div>
              </div>
              <ul className="detail-list">
                <li><span>Reservations</span><span>+92 21 5555 0100</span></li>
                <li><span>Concierge</span><span>stay@luxurystay.com</span></li>
                <li><span>Address</span><span>1 Marina Boulevard, Karachi</span></li>
                <li><span>Hours</span><span>24/7, 365 days</span></li>
              </ul>

              <h3 style={{ fontSize: "1.05rem", marginTop: 20 }}>Our location</h3>
              <div style={{ borderRadius: 16, overflow: "hidden", border: "1px solid var(--line)", marginTop: 10 }}>
                <iframe
                  title="LuxuryStay location map"
                  src="https://www.google.com/maps?q=1+Marina+Boulevard+Karachi&output=embed"
                  width="100%"
                  height="280"
                  style={{ border: 0, display: "block" }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
