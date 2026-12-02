import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthCard from "../components/AuthCard.jsx";
import { forgotPassword, resetPassword } from "../services/authApi.js";

const shell = { minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 };
const form = { display: "flex", flexDirection: "column", gap: 16 };
const note = { fontSize: 13, color: "var(--t2)", lineHeight: 1.6 };
const errorStyle = { ...note, color: "#dc2626" };
const link = { color: "var(--cyan)", fontWeight: 700, textDecoration: "none" };

function useSubmit(action) {
  const [state, setState] = useState({ loading: false, error: "", done: "" });
  async function submit(event) {
    event.preventDefault();
    setState({ loading: true, error: "", done: "" });
    try {
      const data = await action();
      setState({ loading: false, error: "", done: data.message });
    } catch (error) {
      setState({ loading: false, error: error?.response?.data?.message || "Something went wrong. Try again.", done: "" });
    }
  }
  return [state, submit];
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [state, submit] = useSubmit(() => forgotPassword(email.trim()));

  return (
    <div style={shell}>
      <AuthCard title="Forgot password" subtitle="We will send you a link to choose a new one.">
        <form onSubmit={submit} style={form}>
          {state.done ? (
            <p role="status" style={note}>{state.done}</p>
          ) : (
            <>
              <label className="label-dark">
                Email Address
                <input type="email" required autoComplete="email" className="input-dark" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              {state.error ? <p role="alert" style={errorStyle}>{state.error}</p> : null}
              <button type="submit" disabled={state.loading} className="btn-primary" style={{ justifyContent: "center", padding: 13 }}>
                {state.loading ? "Please wait..." : "Send reset link"}
              </button>
            </>
          )}
          <p style={note}><Link to="/login" style={link}>Back to sign in</Link></p>
        </form>
      </AuthCard>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [state, submit] = useSubmit(async () => {
    if (password !== repeat) throw { response: { data: { message: "The two passwords do not match." } } };
    return resetPassword(token, password);
  });

  return (
    <div style={shell}>
      <AuthCard title="Choose a new password" subtitle="At least 8 characters with an uppercase letter, a lowercase letter and a number.">
        <form onSubmit={submit} style={form}>
          {!token ? (
            <p role="alert" style={errorStyle}>This link is incomplete. Request a new one.</p>
          ) : state.done ? (
            <p role="status" style={note}>{state.done}</p>
          ) : (
            <>
              <label className="label-dark">
                New password
                <input type="password" required minLength={8} autoComplete="new-password" className="input-dark" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <label className="label-dark">
                Repeat new password
                <input type="password" required minLength={8} autoComplete="new-password" className="input-dark" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
              </label>
              {state.error ? <p role="alert" style={errorStyle}>{state.error}</p> : null}
              <button type="submit" disabled={state.loading} className="btn-primary" style={{ justifyContent: "center", padding: 13 }}>
                {state.loading ? "Please wait..." : "Save new password"}
              </button>
            </>
          )}
          <p style={note}>
            <Link to="/login" style={link}>Back to sign in</Link>
            {" · "}
            <Link to="/forgot-password" style={link}>Request a new link</Link>
          </p>
        </form>
      </AuthCard>
    </div>
  );
}
