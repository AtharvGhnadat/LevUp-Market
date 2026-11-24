import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { to } from "@/lib/routes";
import "./credentials.css";

type Props = {
  title: string;
  description: string;
  children: ReactNode;
  alternate?: { href: string; label: string };
  mode?: "login" | "signup";
  guide?: { title: string; description: string };
};

export function AuthLayout({ title, description, guide, children, mode, alternate }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const previousTitle = useRef(title);
  useEffect(() => {
    const saved = document.title;
    document.title = title + " · LevUp Projects";
    if (previousTitle.current !== title) heading.current?.focus();
    previousTitle.current = title;
    return () => {
      document.title = saved;
    };
  }, [title]);

  return (
    <section
      className={mode ? "auth-stage auth-stage-split" : "auth-stage"}
      aria-labelledby="auth-title"
    >
      {mode && (
        <aside className="auth-context" aria-label="LevUp Projects">
          <p className="auth-context-label">Account access</p>
          <h2>{mode === "signup" ? "Start your next build." : "Good to see you again."}</h2>
          <p>
            {mode === "signup"
              ? "Create an account to keep project files, orders and custom requests in one place."
              : "Sign in to access your purchased projects, documentation and custom requests."}
          </p>
          <ul className="auth-context-links" aria-label="In your account">
            <li>Project library</li>
            <li>Orders</li>
            <li>Support</li>
          </ul>
        </aside>
      )}
      <div className={mode ? "auth-card auth-card-split" : "auth-card customer-enter"}>
        {(!mode || guide) && (
          <a className="auth-back" href={to("/login")}>
            <ArrowLeft size={16} aria-hidden="true" /> Sign in
          </a>
        )}
        <header className="auth-card-header">
          <h1 id="auth-title" ref={heading} tabIndex={-1}>
            {title}
          </h1>
          <p>{description}</p>
        </header>
        {children}
        {alternate && (
          <p className="auth-card-footer">
            {mode === "signup" ? "Already have an account?" : "New to LevUp Projects?"}{" "}
            <a href={alternate.href}>{alternate.label}</a>
          </p>
        )}
        {guide && (
          <aside className="auth-guide">
            <h2>{guide.title}</h2>
            <p>{guide.description}</p>
          </aside>
        )}
      </div>
    </section>
  );
}
