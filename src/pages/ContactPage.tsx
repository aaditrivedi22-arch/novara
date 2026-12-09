import { useState } from "react";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";

// Note: Textarea component defined below fallback; create file if missing handled by inline.

export function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name || !email || !message) {
      setError("Please fill in name, email and message.");
      return;
    }
    // Demo: no backend. Store locally for demonstration.
    setSent(true);
  };

  return (
    <div className="container contact-page">
      <div className="page-header">
        <h1 className="page-header__title">Contact</h1>
        <p className="page-header__subtitle">We’d love to hear from you. Demo form — messages are not sent to a backend.</p>
      </div>

      <div className="contact-grid">
        <div className="contact-info">
          <div>
            <h3>Email</h3>
            <p>hello@novara.example (demo)</p>
          </div>
          <div>
            <h3>Studio</h3>
            <p>123 Example Street, New York, NY 10001 (demo)</p>
          </div>
          <div>
            <h3>Hours</h3>
            <p>Monday–Friday, 9am–6pm ET</p>
          </div>
          <div>
            <h3>Demo notice</h3>
            <p>This contact form does not transmit messages. Wire it to the Cloudflare Worker when the backend is ready.</p>
          </div>
        </div>

        <div className="account-card">
          {sent ? (
            <div>
              <h2>Message received</h2>
              <p style={{ color: "var(--color-muted)" }}>
                Thanks, {name}. This is a demo — no message was actually sent.
              </p>
              <Button onClick={() => { setSent(false); setName(""); setEmail(""); setSubject(""); setMessage(""); }} style={{ marginTop: "var(--space-4)" }}>
                Send another
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
              <div className="field">
                <label className="field__label">Message</label>
                <textarea
                  className="field__input"
                  style={{ minHeight: 120, border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", padding: "12px 14px" }}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>
              {error && <div className="auth-error">{error}</div>}
              <Button type="submit" fullWidth>Send message</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
