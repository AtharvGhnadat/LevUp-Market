import { to } from "@/lib/routes";
import { cn } from "@/lib/cn";
import { logoMarkPaths, logoMarkViewBox } from "./logo-mark";

/** Isometric engineering block: copper faces with a slate-shadowed side. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox={logoMarkViewBox}
      aria-hidden="true"
      className={cn("h-[34px] w-[31px] shrink-0 sm:h-[40px] sm:w-[36px]", className)}
    >
      {logoMarkPaths.map((path) => (
        <path key={path.d + path.fill} {...path} />
      ))}
    </svg>
  );
}

export function Logo({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <a
      href={to("/")}
      className="inline-flex shrink-0 items-center gap-2"
      aria-label="LevUp Projects home"
    >
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[1.125rem] font-extrabold tracking-[-0.035em] sm:text-[1.3125rem]",
            tone === "light" ? "text-ink" : "text-white",
          )}
        >
          LevUp <span className="text-copper">Projects</span>
        </span>
        <span
          className={cn(
            "mt-1 hidden text-[0.625rem] font-medium tracking-[0.005em] min-[400px]:block",
            tone === "light" ? "text-ink/80" : "text-white/75",
          )}
        >
          Engineering Projects &amp; Development
        </span>
      </span>
    </a>
  );
}
