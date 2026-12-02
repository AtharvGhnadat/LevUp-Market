import { customerRoutes } from "@/workspace/navigation";
import { usePageAnchors } from "@/lib/use-page-anchors";
import { howItWorksHref } from "@/data/navigation";
import { replaceAppLocation, to } from "@/lib/routes";
import { useRoutePath } from "@/resources/navigation";
import { lazy, Suspense, useEffect, useRef } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { PageLoading } from "@/components/layout/PageLoading";
import { CustomProjectBanner } from "@/sections/home/CustomProjectBanner";
import { HomePage } from "@/pages/HomePage";
import { PlannedRoutePage } from "@/pages/PlannedRoutePage";
import { CartProvider } from "@/state/cart";
import { AuthProvider } from "@/auth/AuthProvider";
import { authEntry, safeAuthDestination } from "@/auth/auth-navigation";
import { staffPaths, ticketDetailPattern, ticketPath } from "@/resources/model";

const ResourcePage = lazy(() =>
  import("@/pages/ResourcePage").then((module) => ({ default: module.ResourcePage })),
);
const ProjectsPage = lazy(() =>
  import("@/pages/ProjectsPage").then((module) => ({ default: module.ProjectsPage })),
);
const ProjectDetailPage = lazy(() =>
  import("@/pages/ProjectDetailPage").then((module) => ({
    default: module.ProjectDetailPage,
  })),
);
const CartPage = lazy(() =>
  import("@/pages/CartPage").then((module) => ({ default: module.CartPage })),
);
const CheckoutPage = lazy(() =>
  import("@/pages/CheckoutPage").then((module) => ({ default: module.CheckoutPage })),
);
const CheckoutReturnPage = lazy(() =>
  import("@/pages/CheckoutReturnPage").then((module) => ({
    default: module.CheckoutReturnPage,
  })),
);
const CustomProjectPage = lazy(() =>
  import("@/pages/CustomProjectPage").then((module) => ({
    default: module.CustomProjectPage,
  })),
);
const AuthCredentialsPage = lazy(() =>
  import("@/pages/AuthCredentialsPage").then((module) => ({ default: module.AuthCredentialsPage })),
);
const ForgotPasswordPage = lazy(() =>
  import("@/pages/AuthRecoveryPage").then((module) => ({ default: module.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import("@/pages/AuthRecoveryPage").then((module) => ({ default: module.ResetPasswordPage })),
);
const AuthCallbackPage = lazy(() =>
  import("@/pages/AuthRecoveryPage").then((module) => ({ default: module.AuthCallbackPage })),
);
const AccountPage = lazy(() =>
  import("@/pages/AccountPage").then((module) => ({ default: module.AccountPage })),
);

function SignupRedirect() {
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    replaceAppLocation(authEntry("/signup", safeAuthDestination(query.get("next"))));
  }, []);
  return (
    <p role="status" className="mx-auto w-full max-w-337 px-5 py-20">
      Opening account setup…
    </p>
  );
}

function HowItWorksRedirect() {
  useEffect(() => {
    window.location.replace(to(howItWorksHref));
  }, []);
  return (
    <p role="status" className="mx-auto w-full max-w-337 px-5 py-20">
      Opening{" "}
      <a className="underline" href={to(howItWorksHref)}>
        How it works
      </a>
      ?
    </p>
  );
}

const authPages = {
  "/login": <AuthCredentialsPage mode="login" />,
  "/signup": <AuthCredentialsPage mode="signup" />,
  "/create-account": <AuthCredentialsPage mode="signup" />,
  "/register": <SignupRedirect />,
  "/forgot-password": <ForgotPasswordPage key="reset" />,
  "/resend-confirmation": <ForgotPasswordPage key="confirmation" confirmation />,
  "/reset-password": <ResetPasswordPage />,
  "/auth/callback": <AuthCallbackPage />,
};

/**
 * Minimal path switch for the public shell. Maps 1:1 onto the Next.js App Router
 * routes in the PRD when the platform migrates (app/page.tsx, app/projects/..., etc.).
 */
export default function App() {
  usePageAnchors();
  const path = useRoutePath();
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!window.matchMedia?.("(prefers-reduced-motion: no-preference)").matches) return;
    const animation = mainRef.current?.animate?.([{ opacity: 0.92 }, { opacity: 1 }], {
      duration: 180,
      easing: "ease-out",
    });
    return () => animation?.cancel();
  }, [path]);
  const workspace =
    customerRoutes.some((route) => route.href === path) ||
    path === ticketPath ||
    ticketDetailPattern.test(path) ||
    staffPaths.includes(path);
  const resources = path === "/resources" || path.startsWith("/resources/");
  const authPage = Object.prototype.hasOwnProperty.call(authPages, path)
    ? authPages[path as keyof typeof authPages]
    : null;

  return (
    <CartProvider>
      <AuthProvider>
        <div id="page-top" tabIndex={-1} className="flex min-h-screen flex-col">
          <a
            href="#main"
            className="sr-only z-50 rounded-md bg-alloy px-4 py-2 font-sans text-sm font-semibold text-white shadow-md focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:ring-2 focus:ring-volt-action focus:outline-none"
          >
            Skip to content
          </a>
          <SiteHeader currentPath={path} />
          <main
            id="main"
            ref={mainRef}
            tabIndex={-1}
            className={authPage ? "min-h-[calc(100svh-4rem)] flex-1" : "flex-1"}
          >
            {workspace ? (
              <Suspense fallback={<PageLoading />}>
                <AccountPage path={path} />
              </Suspense>
            ) : resources || ["/docs", "/faq", "/contact", "/about"].includes(path) ? (
              <Suspense fallback={<PageLoading />}>
                <ResourcePage key={path} path={path} />
              </Suspense>
            ) : authPage ? (
              <Suspense fallback={<PageLoading layout="form" />}>{authPage}</Suspense>
            ) : path === "/" ? (
              <HomePage />
            ) : path === "/how-it-works" ? (
              <HowItWorksRedirect />
            ) : path === "/projects" ? (
              <Suspense fallback={<PageLoading layout="catalog" />}>
                <ProjectsPage />
              </Suspense>
            ) : path.startsWith("/projects/") ? (
              (() => {
                try {
                  const slug = decodeURIComponent(path.slice("/projects/".length)).trim();
                  if (!slug) return <PlannedRoutePage path={path} />;
                  return (
                    <Suspense fallback={<PageLoading layout="split" />}>
                      <ProjectDetailPage slug={slug} />
                    </Suspense>
                  );
                } catch {
                  return <PlannedRoutePage path={path} />;
                }
              })()
            ) : path === "/custom-project" ? (
              <Suspense fallback={<PageLoading layout="split" />}>
                <CustomProjectPage />
              </Suspense>
            ) : path === "/cart" ? (
              <Suspense fallback={<PageLoading />}>
                <CartPage />
              </Suspense>
            ) : path === "/checkout" ? (
              <Suspense fallback={<PageLoading layout="split" />}>
                <CheckoutPage />
              </Suspense>
            ) : path === "/checkout/return" ? (
              <Suspense fallback={<PageLoading />}>
                <CheckoutReturnPage />
              </Suspense>
            ) : (
              <PlannedRoutePage path={path} />
            )}
          </main>
          {!authPage &&
            !resources &&
            path !== "/about" &&
            path !== "/cart" &&
            path !== "/checkout" &&
            path !== "/checkout/return" &&
            path !== "/projects" &&
            !path.startsWith("/projects/") &&
            path !== "/custom-project" && <CustomProjectBanner />}
          <SiteFooter currentPath={path} />
        </div>
      </AuthProvider>
    </CartProvider>
  );
}
