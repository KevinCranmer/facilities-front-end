"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { confirmSignUp, signIn, signUp } from "aws-amplify/auth";
import { configureCognito } from "@/lib/cognito";

type LoginMode = "sign-in" | "sign-up" | "confirm";

export function OwnerLoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<LoginMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsBusy(true);

    try {
      await configureCognito();
      if (mode === "sign-up") {
        await signUp({
          username: email.trim().toLowerCase(),
          password,
          options: { userAttributes: { email: email.trim().toLowerCase() } },
        });
        setMode("confirm");
        setMessage("Check your email for the verification code.");
      } else if (mode === "confirm") {
        await confirmSignUp({
          username: email.trim().toLowerCase(),
          confirmationCode: code.trim(),
        });
        setMode("sign-in");
        setMessage("Email verified. You can now sign in.");
      } else {
        const result = await signIn({
          username: email.trim().toLowerCase(),
          password,
        });
        if (result.isSignedIn) {
          router.push("/owner");
        } else if (result.nextStep.signInStep === "CONFIRM_SIGN_UP") {
          setMode("confirm");
          setMessage("Verify your email before signing in.");
        } else {
          setMessage("Complete the additional sign-in step to continue.");
        }
      }
    } catch (error) {
      setMessage((error as Error).message || "Sign-in could not be completed.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <main className="owner-auth-shell">
      <Link className="brand owner-auth-brand" href="/">
        <span className="brand-mark" aria-hidden="true">
          <span />
          <span />
        </span>
        <span>NextBed</span>
      </Link>
      <section className="owner-panel owner-auth-panel">
        <span className="eyebrow">Facility owner portal</span>
        <h1>{mode === "sign-up" ? "Create your owner account" : mode === "confirm" ? "Verify your email" : "Sign in"}</h1>
        <p className="owner-intro">
          Update your facility listing and report current bed availability.
          Access to a facility is enabled after administrator approval.
        </p>

        <form className="owner-form" onSubmit={submit}>
          <label className="owner-field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          {mode !== "confirm" && (
            <label className="owner-field">
              <span>Password</span>
              <input
                type="password"
                autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                minLength={12}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              {mode === "sign-up" && (
                <small>Use at least 12 characters with upper/lowercase, a number, and a symbol.</small>
              )}
            </label>
          )}
          {mode === "confirm" && (
            <label className="owner-field">
              <span>Email verification code</span>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
            </label>
          )}
          <button className="button button-primary owner-submit" disabled={isBusy}>
            {isBusy
              ? "Please wait..."
              : mode === "sign-up"
                ? "Create account"
                : mode === "confirm"
                  ? "Verify email"
                  : "Sign in"}
          </button>
        </form>

        {message && <p className="owner-message" role="status">{message}</p>}

        {mode !== "confirm" && (
          <button
            className="owner-link-button"
            type="button"
            onClick={() => {
              setMessage("");
              setMode(mode === "sign-in" ? "sign-up" : "sign-in");
            }}
          >
            {mode === "sign-in"
              ? "New here? Create an owner account"
              : "Already have an account? Sign in"}
          </button>
        )}
        {mode === "confirm" && (
          <button className="owner-link-button" type="button" onClick={() => setMode("sign-in")}>
            Back to sign in
          </button>
        )}
        <p className="owner-future-auth">
          Google sign-in will be enabled after Google OAuth credentials are configured.
        </p>
      </section>
    </main>
  );
}
