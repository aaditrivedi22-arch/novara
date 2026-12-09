import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (res.ok) navigate("/account");
    else setError(res.error ?? "Login failed.");
  };

  return (
    <div className="container auth-page">
      <div className="auth-card">
        <h1>Welcome back</h1>
        <p className="auth-card__subtitle">Log in to your NOVARA account.</p>
        {error && <div className="auth-error">{error}</div>}
        <form className="auth-card__form" onSubmit={submit}>
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          <Button type="submit" fullWidth disabled={loading}>
            {loading ? "Signing in…" : "Log in"}
          </Button>
        </form>
        <p className="auth-card__footer">
          New here? <Link to="/register">Create an account</Link>
        </p>
        <p style={{ fontSize: 12, color: "var(--color-muted)", marginTop: "var(--space-4)", textAlign: "center" }}>
          Demo auth: any email/password creates a session. Real auth is not implemented.
        </p>
      </div>
    </div>
  );
}
