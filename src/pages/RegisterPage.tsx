import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await register({ firstName, lastName, email, password });
    setLoading(false);
    if (res.ok) navigate("/account");
    else setError(res.error ?? "Registration failed.");
  };

  return (
    <div className="container auth-page">
      <div className="auth-card">
        <h1>Create account</h1>
        <p className="auth-card__subtitle">Join NOVARA for a faster checkout.</p>
        {error && <div className="auth-error">{error}</div>}
        <form className="auth-card__form" onSubmit={submit}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-3)" }}>
            <Input label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            <Input label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
          </div>
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required hint="At least 8 characters." autoComplete="new-password" />
          <Button type="submit" fullWidth disabled={loading}>
            {loading ? "Creating…" : "Create account"}
          </Button>
        </form>
        <p className="auth-card__footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
        <p style={{ fontSize: 12, color: "var(--color-muted)", marginTop: "var(--space-4)", textAlign: "center" }}>
          Demo auth: credentials are stored locally only. Real auth is not implemented.
        </p>
      </div>
    </div>
  );
}
