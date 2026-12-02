import {
  Bell,
  ChevronDown,
  Layers,
  LogIn,
  LogOut,
  Mail,
  ShoppingBag,
  UserRound,
  UserRoundPlus,
  Wrench,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "@/auth/auth-context";
import { authEntry } from "@/auth/auth-navigation";
import { to } from "@/lib/routes";

const customerLinks = [
  { href: "/account", label: "My account", icon: UserRound },
  { href: "/dashboard/projects", label: "My projects", icon: Layers },
  { href: "/dashboard/orders", label: "My orders", icon: ShoppingBag },
  { href: "/dashboard/custom-requests", label: "Custom requests", icon: Wrench },
] as const;

export function AccountNavigation({
  currentPath,
  unread,
}: {
  currentPath: string;
  unread: boolean;
}) {
  const { state, signOutPending, signOutError, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const widget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !widget.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const signedIn = state.status === "signed-in";
  const pending = state.status === "loading" || (signOutPending && !signedIn);
  const returnTo =
    ["/cart", "/checkout", "/custom-project"].includes(currentPath) ||
    currentPath.startsWith("/projects/")
      ? currentPath + window.location.search
      : "/dashboard";

  return (
    <div
      ref={widget}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label="Account"
        aria-controls={menuId}
        aria-expanded={open && !pending}
        aria-busy={pending}
        aria-disabled={pending}
        onClick={() => {
          if (pending) return;
          trigger.current?.focus({ preventScroll: true });
          setOpen((value) => !value);
        }}
        className="market-identity"
      >
        <UserRound size={19} aria-hidden="true" />
        <span className="hidden min-[32rem]:inline">Account</span>
        <ChevronDown className="account-chevron size-4" aria-hidden="true" />
        {signedIn && unread && <span className="account-indicator" aria-hidden="true" />}
      </button>
      {pending && (
        <span className="sr-only" role="status">
          Checking account…
        </span>
      )}
      <div id={menuId} hidden={!open || pending} className="nav-flyout market-account-panel">
        {signedIn ? (
          <>
            {customerLinks.map(({ href, label, icon: Icon }) => (
              <a
                key={href}
                href={to(href)}
                aria-current={
                  currentPath === href
                    ? "page"
                    : href === "/account" && currentPath.startsWith("/account/")
                      ? "location"
                      : undefined
                }
                className="nav-panel-link account-row"
              >
                <Icon size={19} aria-hidden="true" />
                {label}
              </a>
            ))}
            <a
              className="nav-panel-link account-row"
              href={to("/dashboard/notifications")}
              aria-current={currentPath === "/dashboard/notifications" ? "page" : undefined}
            >
              <Bell size={19} aria-hidden="true" />
              Notifications
            </a>
            {unread && (
              <a className="nav-panel-link account-row" href={to("/dashboard/messages")}>
                <Mail size={19} aria-hidden="true" />
                Unread support replies
              </a>
            )}
            <div className="account-menu-separator">
              <button
                type="button"
                disabled={signOutPending}
                onClick={() => {
                  trigger.current?.focus({ preventScroll: true });
                  void signOut();
                }}
                className="nav-panel-link account-row w-full disabled:opacity-60"
              >
                <LogOut size={19} aria-hidden="true" />
                {signOutPending ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </>
        ) : (
          <>
            <a
              className="nav-panel-link account-row"
              href={authEntry("/login", returnTo)}
              aria-current={currentPath === "/login" ? "page" : undefined}
            >
              <LogIn size={19} aria-hidden="true" /> Sign in
            </a>
            <a
              className="nav-panel-link account-row"
              href={authEntry("/signup", returnTo)}
              aria-current={currentPath === "/signup" ? "page" : undefined}
            >
              <UserRoundPlus size={19} aria-hidden="true" /> Create account
            </a>
          </>
        )}
        {signOutError && (
          <p role="alert" className="px-3 py-2 text-sm text-red-800">
            {signOutError}
          </p>
        )}
      </div>
    </div>
  );
}
