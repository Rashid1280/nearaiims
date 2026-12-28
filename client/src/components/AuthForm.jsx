import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Field from "./Field";
import heroImage from "../assets/hero.webp";
import { GoogleLogin } from "@react-oauth/google";

// Shared login/signup form. Used standalone on /login and /register,
// and inline when a logged-out user tries to book a property.
function AuthForm({ mode, onSuccess, onSwitchMode, compact = false }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { setUser } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (mode === "register") {
        await api.post("/api/auth/register", {
          name,
          email,
          password,
          phone,
        });
      }
      // login mode, or right after a successful registration
      const response = await api.post("/api/auth/login", { email, password });
      setUser(response.data.user);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  // Google gives us a signed ID token; our backend verifies it
  async function handleGoogleSuccess(credentialResponse) {
    setError("");
    try {
      const response = await api.post("/api/auth/google", {
        credential: credentialResponse.credential,
      });
      setUser(response.data.user);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Google sign-in failed");
    }
  }

  const form = (
    <form
      onSubmit={handleSubmit}
      className={compact ? "flex flex-col gap-4" : "mt-8 flex flex-col gap-4"}
    >
      {mode === "register" && (
        <Field label="Full name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
            className="field"
          />
        </Field>
      )}

      <Field label="Email">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          className="field"
        />
      </Field>

      <Field label="Password">
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={
              mode === "register" ? "new-password" : "current-password"
            }
            required
            className="field pr-12"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted transition-colors hover:text-ink"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </Field>

      {mode === "register" && (
        <Field label="Phone number">
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            required
            className="field"
          />
        </Field>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-danger-soft p-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="btn btn-primary mt-1 min-h-12 w-full text-base"
      >
        {submitting
          ? "Please wait..."
          : mode === "register"
            ? "Sign up"
            : "Log in"}
      </button>

      {onSwitchMode && (
        <button
          type="button"
          onClick={onSwitchMode}
          className="text-center text-sm font-semibold text-brand hover:underline"
        >
          {mode === "register"
            ? "Already have an account? Log in"
            : "New here? Sign up"}
        </button>
      )}
    </form>
  );

  const googleSection = (
    <div className="mt-6">
      <div className="mb-4 flex items-center gap-3 text-sm text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={() => setError("Google sign-in failed")}
          text="continue_with"
        />
      </div>
    </div>
  );

  if (compact)
    return (
      <>
        {form}
        {googleSection}
      </>
    );

  return (
    <div className="container-page py-10 md:py-16">
      <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2 lg:gap-20">
        <div className="mx-auto w-full max-w-md">
          <h1 className="text-4xl">
            {mode === "register" ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-3 text-muted">
            {mode === "register"
              ? "Book a stay near AIIMS, or list your own place."
              : "Log in to book a stay or manage your listings."}
          </p>

          {form}
          {googleSection}

          <p className="mt-6 text-sm text-muted">
            {mode === "register"
              ? "Already have an account?"
              : "New to NearAIIMS?"}{" "}
            <Link
              to={mode === "register" ? "/login" : "/register"}
              className="font-semibold text-brand hover:underline"
            >
              {mode === "register" ? "Log in" : "Create an account"}
            </Link>
          </p>
        </div>

        <div className="hidden rounded-[2rem] bg-mist p-10 md:block">
          <img src={heroImage} alt="" className="w-full" />
          <p className="mt-6 max-w-xs font-display text-2xl leading-snug font-semibold">
            A comfortable place to stay, close to the hospital.
          </p>
        </div>
      </div>
    </div>
  );
}

export default AuthForm;
