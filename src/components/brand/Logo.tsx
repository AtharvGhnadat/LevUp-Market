import { to } from "@/lib/routes";
import { cn } from "@/lib/cn";
import { logoMarkPaths, logoMarkViewBox } from "./logo-mark";

/** Isometric engineering block: copper faces with a slate-shadowed side. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox={logoMarkViewBox}
      aria-hidden="true"
      className={cn(
        "h-[25px] w-[22px] shrink-0 min-[360px]:h-[27px] min-[360px]:w-[24px] min-[400px]:h-[34px] min-[400px]:w-[31px] sm:h-[40px] sm:w-[36px]",
        className,
      )}
    >
      {logoMarkPaths.map((path) => (
        <path key={path.d + path.fill} {...path} />
      ))}
    </svg>
  );
}

export function Logo({
  tone = "light",
  compactOnMobile = true,
}: {
  tone?: "light" | "dark";
  compactOnMobile?: boolean;
}) {
  return (
    <a
      href={to("/")}
      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 min-[400px]:gap-2.5 sm:gap-3"
      aria-label="LevUp Projects home"
    >
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "whitespace-nowrap font-display text-[0.875rem] font-extrabold tracking-[-0.03em] min-[360px]:text-[1rem] min-[400px]:text-[1.0625rem] sm:text-[1.25rem] sm:tracking-[-0.035em] lg:text-[1.3125rem]",
            tone === "light" ? "text-ink" : "text-white",
          )}
        >
          LevUp <span className="text-copper">Projects</span>
        </span>
        <span
          className={cn(
            "mt-1 text-[0.625rem] font-medium tracking-[0.005em]",
            compactOnMobile ? "hidden min-[480px]:block" : "block",
            tone === "light" ? "text-ink/80" : "text-white/75",
          )}
        >
          Engineering Projects &amp; Development
        </span>
      </span>
    </a>
  );
}
