import {
  checkGoogleProvider,
  googleSignInConfigured,
  googleErrorMessage,
  signInWithGoogle,
} from "@/auth/google-sign-in";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GoogleIcon } from "@/components/brand/GoogleIcon";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthField, AuthNotice } from "@/components/auth/AuthFields";
import { Button } from "@/components/ui/Button";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { replaceAppLocation, to } from "@/lib/routes";
import {
  authCallbackUrl,
  authEntry,
  rememberAuthDestination,
  safeAuthDestination,
} from "@/auth/auth-navigation";
import { timeAuthOperation } from "@/auth/auth-timing";
import { CustomerSessionError, requireCustomerSession } from "@/auth/verify-session";
import {
  authErrorMessage,
  confirmationError,
  emailError,
  newPasswordError,
  passwordHint,
} from "@/auth/auth-validation";
import { useAuthForm } from "@/auth/use-auth-form";
import { useAuth } from "@/auth/auth-context";

const rememberedEmailKey = "levup-remembered-email";

function readRememberedEmail() {
  try {
    return localStorage.getItem(rememberedEmailKey) ?? "";
  } catch {
    return "";
  }
}

function rememberEmail(value: string) {
  try {
    if (value) localStorage.setItem(rememberedEmailKey, value);
    else localStorage.removeItem(rememberedEmailKey);
  } catch {
    /* The form also works when storage is unavailable. */
  }
}

export function AuthCredentialsPage({ mode }: { mode: "login" | "signup" }) {
  const signup = mode === "signup";
  const [savedEmail] = useState(() => (signup ? "" : readRememberedEmail()));
  const params = new URLSearchParams(window.location.search);
  const destination = safeAuthDestination(
    params.get("next") ?? (signup ? "/account/profile" : null),
  );
  const { state } = useAuth();
  const [googlePending, setGooglePending] = useState(false);
  const inFlight = useRef(false);
  const resending = useRef(false);
  const configured = isSupabaseConfigured();
  const [googleProvider, setGoogleProvider] = useState<"enabled" | "disabled" | "unknown">(
    "unknown",
  );
  useEffect(() => {
    if (!configured || !googleSignInConfigured) return;
    const controller = new AbortController();
    void checkGoogleProvider(controller.signal).then((status) => {
      if (!controller.signal.aborted) setGoogleProvider(status);
    });
    return () => controller.abort();
  }, [configured]);
  const googleDisabled = googleProvider === "disabled";

  const [error, setError] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [emailSentTo, setEmailSentTo] = useState("");
  const [resendPending, setResendPending] = useState(false);
  const [resendNotice, setResendNotice] = useState("");
  const expired = params.get("reason") === "expired";
  const reset = params.get("reason") === "reset";

  const { errors, pending, onSubmit } = useAuthForm(
    (values) => ({
      ...(signup && {
        name: !values.name?.trim()
          ? "Enter your full name."
          : values.name.trim().length > 80
            ? "Use 80 characters or fewer."
            : undefined,
      }),
      email: emailError(values.email ?? ""),
      password: signup
        ? newPasswordError(values.password ?? "")
        : !values.password
          ? "Enter your password."
          : undefined,
      ...(signup && { confirmation: confirmationError(values.password, values.confirmation) }),
    }),
    async (values) => {
      setError("");
      setNeedsConfirmation(false);
      try {
        const auth = getSupabaseClient().auth;
        const email = values.email.trim();
        if (signup) {
          rememberAuthDestination(destination);
          const { data, error: failure } = await timeAuthOperation("signup.request", () =>
            auth.signUp({
              email,
              password: values.password,
              options: {
                data: { full_name: values.name.trim() },
                emailRedirectTo: authCallbackUrl("/auth/callback"),
              },
            }),
          );
          if (failure) {
            if (
              failure.code === "user_already_exists" ||
              failure.code === "email_exists" ||
              (!failure.code && failure.status === 422)
            ) {
              setEmailSentTo(email);
            } else {
              setError(
                authErrorMessage(failure, "We couldn't start account setup. Please try again."),
              );
            }
            return;
          }
          if (!data.session || !data.user?.email_confirmed_at || data.user.is_anonymous) {
            if (data.session) await auth.signOut({ scope: "local" });
            setEmailSentTo(email);
            return;
          }
          await requireCustomerSession(auth, data.session);
        } else {
          const { data, error: failure } = await timeAuthOperation("password.request", () =>
            auth.signInWithPassword({ email, password: values.password }),
          );
          if (failure) {
            setNeedsConfirmation(failure.code === "email_not_confirmed");
            setError(
              authErrorMessage(
                failure,
                "We couldn't sign you in. Check your email and password and try again.",
              ),
            );
            return;
          }
          if (!data.session || !data.user?.email_confirmed_at || data.user.is_anonymous) {
            if (data.session) await auth.signOut({ scope: "local" });
            setNeedsConfirmation(true);
            setError(
              "Confirm your email before signing in. Check your inbox for the confirmation link.",
            );
            return;
          }
          await requireCustomerSession(auth, data.session);
          rememberEmail(values.rememberEmail ? email : "");
        }
        replaceAppLocation(to(destination));
      } catch (failure) {
        setError(
          failure instanceof CustomerSessionError
            ? "We couldn’t verify your session. Please sign in again."
            : "We couldn't reach account services. Please try again.",
        );
      }
    },
    inFlight,
  );

  async function continueWithGoogle() {
    if (inFlight.current || !configured || googleDisabled) return;
    inFlight.current = true;
    setError("");
    setNeedsConfirmation(false);
    setGooglePending(true);
    try {
      await signInWithGoogle();
      replaceAppLocation(to(destination));
    } catch (failure) {
      setError(googleErrorMessage(failure));
    } finally {
      inFlight.current = false;
      setGooglePending(false);
    }
  }

  async function resend() {
    if (resending.current) return;
    resending.current = true;
    setError("");
    setResendNotice("");
    setResendPending(true);
    try {
      const { error: failure } = await getSupabaseClient().auth.resend({
        type: "signup",
        email: emailSentTo,
        options: { emailRedirectTo: authCallbackUrl("/auth/callback") },
      });
      if (failure?.status === 429) {
        setError("Too many requests. Wait a moment before trying again.");
      } else if (failure && (!failure.status || failure.status >= 500)) {
        setError("We couldn’t reach account services. Please try again.");
      } else {
        setResendNotice(
          "If this address can receive another confirmation link, we'll send one shortly.",
        );
      }
    } catch {
      setError("We couldn't reach account services. Please try again.");
    } finally {
      resending.current = false;
      setResendPending(false);
    }
  }

  if (emailSentTo) {
    return (
      <AuthLayout
        mode="signup"
        title="Check your inbox"
        description="Follow the email confirmation link to finish setting up your account."
        guide={{
          title: "Use the same browser",
          description:
            "Open the link in the browser you used to create your account. Check junk mail if the message is taking longer than expected.",
        }}
      >
        <AuthNotice>
          If this address can receive a confirmation link, you’ll get an email shortly.
        </AuthNotice>
        {error && (
          <div className="mt-3">
            <AuthNotice error>{error}</AuthNotice>
          </div>
        )}
        {resendNotice && (
          <div className="mt-3">
            <AuthNotice>{resendNotice}</AuthNotice>
          </div>
        )}
        <div className="mt-5">
          <Button variant="outline" onClick={() => void resend()} disabled={resendPending}>
            {resendPending ? "Sending…" : "Resend confirmation"}
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      mode={mode}
      alternate={{
        href: authEntry(signup ? "/login" : "/signup", destination),
        label: signup ? "Sign in" : "Create Account",
      }}
      title={signup ? "Create Account" : "Sign in"}
      description={
        signup ? "Set up your LevUp Projects account." : "Continue to your LevUp Projects account."
      }
    >
      {state.status === "loading" && !pending && !googlePending ? (
        <AuthNotice>Checking your session…</AuthNotice>
      ) : state.status === "signed-in" ? (
        <AuthNotice>
          You’re already signed in.{" "}
          <a
            href={to(destination)}
            className="font-medium text-volt-text underline underline-offset-3"
          >
            Continue
          </a>
        </AuthNotice>
      ) : (
        <form
          onSubmit={(event) => void onSubmit(event)}
          noValidate
          aria-busy={pending || googlePending}
          className={signup ? "credential-form auth-signup-form" : "credential-form"}
        >
          {googleSignInConfigured && (
            <>
              <button
                type="button"
                disabled={!configured || pending || googlePending || googleDisabled}
                aria-describedby={googleDisabled ? "google-availability" : undefined}
                onClick={() => void continueWithGoogle()}
                className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-alloy bg-white px-4 text-sm font-semibold text-alloy transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <GoogleIcon className="size-4 shrink-0" />
                <span>{googlePending ? "Connecting to Google…" : "Continue with Google"}</span>
              </button>
              {googleDisabled && (
                <p id="google-availability" className="text-sm text-muted">
                  Google sign-in is not enabled here. Continue with email.
                </p>
              )}
              <div className="auth-divider my-1.5">
                <span>or use email</span>
              </div>
            </>
          )}
          {!configured && (
            <AuthNotice error>Account services aren’t available in this environment.</AuthNotice>
          )}
          {!signup && expired && (
            <AuthNotice>Your session expired. Sign in to continue.</AuthNotice>
          )}
          {!signup && reset && (
            <AuthNotice>Password updated. Sign in with your new password.</AuthNotice>
          )}
          {error && <AuthNotice error>{error}</AuthNotice>}
          {!signup && needsConfirmation && (
            <a
              className="text-sm font-medium text-volt-text underline underline-offset-3"
              href={to("/resend-confirmation")}
            >
              Resend confirmation email
            </a>
          )}
          {Object.values(errors).some(Boolean) && (
            <AuthNotice error>Check the highlighted fields and try again.</AuthNotice>
          )}
          {signup && (
            <AuthField
              name="name"
              label="Full name"
              autoComplete="name"
              required
              error={errors.name}
            />
          )}
          <AuthField
            name="email"
            label="Email address"
            defaultValue={savedEmail}
            placeholder={signup ? undefined : "Enter your email address"}
            autoComplete="email"
            type="email"
            required
            error={errors.email}
          />
          <AuthField
            name="password"
            label="Password"
            type="password"
            placeholder={signup ? undefined : "Enter your password"}
            autoComplete={signup ? "new-password" : "current-password"}
            required
            hint={signup ? passwordHint : undefined}
            error={errors.password}
          />
          {signup ? (
            <>
              <AuthField
                name="confirmation"
                label="Confirm password"
                type="password"
                autoComplete="new-password"
                required
                error={errors.confirmation}
              />
            </>
          ) : (
            <div className="auth-options">
              <label>
                <input
                  type="checkbox"
                  name="rememberEmail"
                  defaultChecked={Boolean(savedEmail)}
                  onChange={(event) => {
                    if (!event.currentTarget.checked) rememberEmail("");
                  }}
                />
                Remember my email
              </label>
              <a
                className="auth-text-link inline-flex min-h-11 items-center"
                href={to("/forgot-password")}
              >
                Forgot password?
              </a>
            </div>
          )}
          <Button
            type="submit"
            variant="ink"
            className="auth-submit w-full sm:h-12 sm:text-base"
            disabled={pending || googlePending || !configured}
          >
            {pending
              ? signup
                ? "Creating account…"
                : "Signing in…"
              : signup
                ? "Create Account"
                : "Sign In"}
            <ArrowRight size={16} aria-hidden="true" />
          </Button>
          {signup && (
            <p className="text-center text-[0.72rem] text-muted">
              By creating an account, you agree to our{" "}
              <a
                href={to("/terms")}
                className="font-medium text-volt-text underline underline-offset-2 hover:underline"
              >
                Terms
              </a>{" "}
              and{" "}
              <a
                href={to("/privacy")}
                className="font-medium text-volt-text underline underline-offset-2 hover:underline"
              >
                Privacy Policy
              </a>
              .
            </p>
          )}
        </form>
      )}
    </AuthLayout>
  );
}
