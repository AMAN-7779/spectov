import React, { useEffect, useState } from "react";
import { Activity, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { PaymentTrace, samplePayment } from "./PaymentTrace.jsx";
import App from "../App.jsx";
import { requestApi } from "../api/webmorphApi.js";
import "./account.css";

export default function AccountWorkspace() {
  const [preview, setPreview] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const ended = () => { setUser(null); setRegister(false); setError("Your session has ended. Sign in again."); };
    window.addEventListener("session-ended", ended);
    requestApi("/auth/session").then(result => { if (active) setUser(result.user); })
      .catch(reason => { if (active && reason.status !== 401) setError(reason.message); })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; window.removeEventListener("session-ended", ended); };
  }, []);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const result = await requestApi(register ? "/auth/register" : "/auth/login", Object.fromEntries(form));
      setUser(result.user);
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true);
    try {
      await requestApi("/auth/logout", {});
      setError(""); setRegister(false); setUser(null);
    } catch (reason) {
      if (reason.status === 401) setUser(null);
      setError(reason.message);
    } finally { setBusy(false); }
  }
  if (checking) return <main className="account-page">Opening your workspace…</main>;
  if (user) return <><div className="account-strip"><span>Signed in as <strong>{user.email}</strong></span>
    <button disabled={busy} onClick={signOut}>Sign out</button>{error && <span role="alert">{error}</span>}</div><App key={user.email}/></>;
  return <main className={preview ? "welcome-shell demo-open" : "welcome-shell"}>
    <header className="welcome-nav"><div className="welcome-brand"><Activity aria-hidden="true"/>WebMorph</div>
      <button onClick={() => setPreview(!preview)}>{preview ? "Back to sign in" : "Explore a sample payment"}</button></header>
    {preview ? <div className="welcome-sample"><PaymentTrace transactions={[samplePayment]} sample/></div> :
    <div className="welcome-stage"><div className="color-ribbon" aria-hidden="true"/>
    <section className="welcome-form"><div className="lock-symbol"><LockKeyhole size={21}/></div>
      <h1>{register ? "Create your account" : "Sign in to WebMorph"}</h1>
      <p>{register ? "Set up your personal payments workspace." : "Open your payments workspace."}</p>
      <form onSubmit={submit} key={String(register)}>
        <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
        <label>Password<span className="password-field"><input name="password" type={showPassword ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 10 : 1} maxLength={256}/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
        {register && <small>Use at least 10 characters.</small>}
        {error && <p role="alert">{error}</p>}
        <button className="account-primary" disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
      </form><button className="account-switch" disabled={busy} onClick={() => { setRegister(!register); setShowPassword(false); setError(""); }}>
        {register ? "Already have an account? Sign in" : "New to WebMorph? Create an account"}</button>
    </section></div>}</main>;
}
