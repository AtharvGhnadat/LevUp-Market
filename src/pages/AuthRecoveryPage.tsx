import { Lock, Mail } from "lucide-react";
import { useRef, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthField, AuthNotice } from "@/components/auth/AuthFields";
import { Button, ButtonLink } from "@/components/ui/Button";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { replaceAppLocation, to } from "@/lib/routes";
import {
  authCallbackUrl,
  consumeAuthDestination,
  isRecoverySession,
  setRecoverySession,
} from "@/auth/auth-navigation";
import { readSessionId, verifyCustomerSession } from "@/auth/verify-session";
import {
  authErrorMessage,
  confirmationError,
  emailError,
  newPasswordError,
  passwordHint,
} from "@/auth/auth-validation";
import { useAuthForm } from "@/auth/use-auth-form";
import { useAuthLink } from "@/auth/use-auth-link";

const inboxGuide = {
  title: "Open the link here",
  description:
    "Use the same browser that requested the email. If the link has expired, request a new one.",
};

export function ForgotPasswordPage({ confirmation = false }: { confirmation?: boolean }) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const configured = isSupabaseConfigured();
  const { errors, pending, onSubmit } = useAuthForm(
    ({ email }) => ({ email: emailError(email ?? "") }),
    async ({ email }) => {
      setError("");
      try {
        const auth = getSupabaseClient().auth;
        const address = email.trim();
        const { error: failure } = confirmation
          ? await auth.resend({
              type: "signup",
              email: address,
              options: { emailRedirectTo: authCallbackUrl("/auth/callback") },
            })
          : await auth.resetPasswordForEmail(address, {
              redirectTo: authCallbackUrl("/reset-password"),
            });
        if (
          failure &&
          (failure.status === 429 || failure.status === 0 || (failure.status ?? 0) >= 500)
        ) {
          setError(authErrorMessage(failure, "We couldn't send a link. Please try again."));
          return;
        }
        setSubmitted(true);
      } catch {
        setError("We couldn't reach account services. Please try again.");
      }
    },
  );

  return (
    <AuthLayout
      title={
        submitted
          ? "Check your inbox"
          : confirmation
            ? "Resend confirmation"
            : "Reset your password"
      }
      description={
        submitted
          ? "Look for a message from LevUp."
          : confirmation
            ? "Enter the email you used to create your account."
            : "Enter your account email to request a password reset link."
      }
      guide={inboxGuide}
    >
      {submitted ? (
        <>
          <AuthNotice>
            {confirmation
              ? "If this address can receive a confirmation link, we’ll send one shortly."
              : "If an account uses this address, we’ll send a password reset link."}
          </AuthNotice>
          <Button className="mt-4" variant="outline" onClick={() => setSubmitted(false)}>
            Use another email
          </Button>
        </>
      ) : (
        <form
          onSubmit={(event) => void onSubmit(event)}
          noValidate
          aria-busy={pending}
          className="space-y-4"
        >
          {!configured && (
            <AuthNotice error>Account services aren’t available in this environment.</AuthNotice>
          )}
          {error && <AuthNotice error>{error}</AuthNotice>}
          <AuthField
            name="email"
            label="Email address"
            type="email"
            icon={Mail}
            autoComplete="email"
            required
            error={errors.email}
          />
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={pending || !configured}
          >
            {pending ? "Sending…" : confirmation ? "Send confirmation link" : "Send reset link"}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const link = useAuthLink("recovery");
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [error, setError] = useState("");
  const [returnPending, setReturnPending] = useState(false);
  const returning = useRef(false);

  async function returnToLogin() {
    if (returning.current || link.status !== "ready") return;
    returning.current = true;
    setError("");
    setReturnPending(true);
    try {
      const auth = getSupabaseClient().auth;
      const { data, error: sessionError } = await auth.getSession();
      if (sessionError) throw sessionError;
      if (data.session && readSessionId(data.session) === link.sessionId) {
        const { error: failure } = await auth.signOut({ scope: "global" });
        if (failure) throw failure;
      }
      if (isRecoverySession(link.sessionId)) setRecoverySession(null);
      replaceAppLocation(to("/login?reason=reset"));
    } catch {
      setError("Your password was updated. We couldn't close the recovery session. Try again.");
    } finally {
      returning.current = false;
      setReturnPending(false);
    }
  }

  const { errors, pending, onSubmit } = useAuthForm(
    ({ password, confirmation }) => ({
      password: newPasswordError(password ?? ""),
      confirmation: confirmationError(password, confirmation),
    }),
    async ({ password }) => {
      setError("");
      if (link.status !== "ready") return;
      try {
        const auth = getSupabaseClient().auth;
        const { data, error: sessionError } = await auth.getSession();
        const session = data.session;
        if (sessionError || !session || readSessionId(session) !== link.sessionId) {
          setError("This recovery session is no longer valid. Request a new link.");
          return;
        }
        const verified = await verifyCustomerSession(auth, session);
        const latest = await auth.getSession();
        if (
          verified.status !== "signed-in" ||
          verified.user.id !== link.userId ||
          !latest.data.session ||
          latest.data.session.user.id !== link.userId ||
          readSessionId(latest.data.session) !== link.sessionId
        ) {
          setError("This recovery session is no longer valid. Request a new link.");
          return;
        }
        const { error: failure } = await auth.updateUser({ password });
        if (failure) {
          setError(
            authErrorMessage(
              failure,
              "We couldn't update your password. Try again or request a new link.",
            ),
          );
          return;
        }
        setPasswordSaved(true);
        await returnToLogin();
      } catch {
        setError("We couldn't reach account services. Please try again.");
      }
    },
  );

  return (
    <AuthLayout
      title="Choose a new password"
      description="Update the password for your LevUp account."
      guide={inboxGuide}
    >
      {link.status === "checking" && <AuthNotice>Checking your password reset link…</AuthNotice>}
      {link.status === "invalid" && (
        <>
          <AuthNotice error>This password reset link is invalid or expired.</AuthNotice>
          <ButtonLink href={to("/forgot-password")} variant="primary" className="mt-5">
            Request a new link
          </ButtonLink>
        </>
      )}
      {link.status === "ready" &&
        (passwordSaved ? (
          <div className="space-y-4">
            <AuthNotice>Your password was updated.</AuthNotice>
            {error && <AuthNotice error>{error}</AuthNotice>}
            <Button variant="primary" onClick={() => void returnToLogin()} disabled={returnPending}>
              {returnPending ? "Finishing…" : "Return to Sign In"}
            </Button>
          </div>
        ) : (
          <form
            onSubmit={(event) => void onSubmit(event)}
            noValidate
            aria-busy={pending}
            className="space-y-4"
          >
            {error && <AuthNotice error>{error}</AuthNotice>}
            <AuthField
              name="password"
              label="New password"
              type="password"
              icon={Lock}
              autoComplete="new-password"
              required
              hint={passwordHint}
              error={errors.password}
            />
            <AuthField
              name="confirmation"
              label="Confirm password"
              type="password"
              icon={Lock}
              autoComplete="new-password"
              required
              error={errors.confirmation}
            />
            <Button
              type="submit"
              variant="primary"
              className="min-h-12 font-sans"
              disabled={pending}
            >
              {pending ? "Updating…" : "Update password"}
            </Button>
          </form>
        ))}
    </AuthLayout>
  );
}

function continueAfterConfirmation() {
  replaceAppLocation(to(consumeAuthDestination()));
}

export function AuthCallbackPage() {
  const state = useAuthLink("confirmation", continueAfterConfirmation);

  return (
    <AuthLayout
      title="Confirm your email"
      description="Finish creating your LevUp account."
      guide={{
        title: "Check your latest email",
        description:
          "Confirmation links can expire. A new account request can send a fresh link when the address is eligible.",
      }}
    >
      {state.status === "invalid" ? (
        <>
          <AuthNotice error>
            This confirmation link is invalid or expired. Request a fresh link below.
          </AuthNotice>
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href={to("/resend-confirmation")} variant="primary">
              Resend confirmation
            </ButtonLink>
          </div>
        </>
      ) : (
        <AuthNotice>Checking your confirmation link…</AuthNotice>
      )}
    </AuthLayout>
  );
}
