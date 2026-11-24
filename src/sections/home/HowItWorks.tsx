import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/cn";
import { to } from "@/lib/routes";
import {
  CustomStep1Artwork,
  CustomStep2Artwork,
  CustomStep3Artwork,
  CustomStep4Artwork,
  ReadyStep1Artwork,
  ReadyStep2Artwork,
  ReadyStep3Artwork,
  ReadyStep4Artwork,
} from "./how-it-works/HowItWorksArtworks";

type TabMode = "ready-made" | "custom";

const readyMadeSteps = [
  {
    code: "01",
    title: "Explore Projects",
    body: "Browse our curated catalog of ready-made engineering projects.",
    artwork: ReadyStep1Artwork,
  },
  {
    code: "02",
    title: "Choose Package",
    body: "Select the package that fits your needs (e.g., design files, components, or full kit).",
    artwork: ReadyStep2Artwork,
  },
  {
    code: "03",
    title: "Secure Checkout",
    body: "Complete your order with a fast, secure, and encrypted checkout.",
    artwork: ReadyStep3Artwork,
  },
  {
    code: "04",
    title: "Receive Delivery",
    body: "Get instant access to your project files, documentation, and any included resources.",
    artwork: ReadyStep4Artwork,
  },
];

const customSteps = [
  {
    code: "01",
    title: "Submit Requirements",
    body: "Tell us what you want to build and share your project requirements.",
    artwork: CustomStep1Artwork,
  },
  {
    code: "02",
    title: "Review Quotation",
    body: "Review the proposed scope, timeline and pricing.",
    artwork: CustomStep2Artwork,
  },
  {
    code: "03",
    title: "Track Development",
    body: "Follow development progress and agreed milestones.",
    artwork: CustomStep3Artwork,
  },
  {
    code: "04",
    title: "Receive Project",
    body: "Review and receive your completed project deliverables.",
    artwork: CustomStep4Artwork,
  },
];

function CubeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-4 w-4 shrink-0", className)}
      aria-hidden="true"
    >
      <path d="M10 2.5l7 3.5v8l-7 3.5-7-3.5v-8l7-3.5z" />
      <path d="M10 6v12" />
      <path d="M17 6l-7 4-7-4" />
    </svg>
  );
}

function CodeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-4 w-4 shrink-0", className)}
      aria-hidden="true"
    >
      <path d="M6 7l-3.5 3 3.5 3" />
      <path d="M14 7l3.5 3-3.5 3" />
      <line x1="11" y1="5.5" x2="9" y2="14.5" />
    </svg>
  );
}

export function HowItWorks() {
  const [activeTab, setActiveTab] = useState<TabMode>("ready-made");

  const steps = activeTab === "ready-made" ? readyMadeSteps : customSteps;

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="scroll-mt-24 min-[88rem]:scroll-mt-28 border-b border-alloy/15 bg-mineral py-[clamp(1.75rem,6svh,4.5rem)]"
    >
      <Container className="@container">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-0.5 w-6 shrink-0 bg-volt" aria-hidden="true" />
            <span className="font-mono text-xs font-bold tracking-[0.16em] text-alloy">
              THE LEVUP PROCESS
            </span>
          </div>
          <h2
            id="how-title"
            className="mt-2.5 font-display text-[clamp(1.5rem,3.7vw,2.5rem)] leading-tight font-bold tracking-tight text-alloy"
          >
            How LevUp Projects Works
          </h2>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Two ways to bring your engineering ideas to life.
          </p>
        </div>

        <div
          role="group"
          aria-label="Project type"
          className="mt-5 grid w-full max-w-md grid-cols-2 gap-1 rounded-xl border border-alloy/35 p-1"
        >
          <button
            type="button"
            aria-pressed={activeTab === "ready-made"}
            aria-controls="how-project-steps"
            onClick={() => setActiveTab("ready-made")}
            className={cn(
              "flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-lg px-2 py-1.5 text-center font-display text-xs leading-snug font-bold wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-text sm:text-sm",
              activeTab === "ready-made"
                ? "bg-alloy text-white"
                : "text-alloy hover:bg-mineral-deep",
            )}
          >
            <CubeIcon className="hidden @min-[24rem]:block" />
            <span>Ready-Made Projects</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "custom"}
            aria-controls="how-project-steps"
            onClick={() => setActiveTab("custom")}
            className={cn(
              "flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-lg px-2 py-1.5 text-center font-display text-xs leading-snug font-bold wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-text sm:text-sm",
              activeTab === "custom" ? "bg-alloy text-white" : "text-alloy hover:bg-mineral-deep",
            )}
          >
            <CodeIcon className="hidden @min-[24rem]:block" />
            <span>Custom Development</span>
          </button>
        </div>

        <ol
          id="how-project-steps"
          className="mt-5 grid gap-x-5 gap-y-3 @min-[33rem]:grid-cols-2 @min-[56rem]:grid-cols-4"
        >
          {steps.map((step) => {
            const Artwork = step.artwork;
            return (
              <li
                key={step.code}
                className="grid min-w-0 grid-cols-[minmax(0,0.46fr)_minmax(0,1fr)] items-center gap-3 border-t border-alloy/20 py-3 @min-[56rem]:grid-cols-1 @min-[56rem]:items-start @min-[56rem]:gap-2.5"
              >
                <div className="h-[clamp(3.5rem,15svh,5.5rem)] min-w-0 @min-[56rem]:h-[clamp(5.5rem,19svh,9rem)]">
                  <Artwork className="block size-full" />
                </div>
                <div className="min-w-0">
                  <span aria-hidden="true" className="font-mono text-xs font-bold text-volt-text">
                    {step.code}
                  </span>
                  <h3 className="font-display text-sm leading-snug font-bold wrap-anywhere text-alloy sm:text-base">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-snug wrap-anywhere text-muted sm:text-sm">
                    {step.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-4 flex sm:justify-end">
          <ButtonLink
            href={to(activeTab === "ready-made" ? "/projects" : "/custom-project")}
            className="h-auto min-h-11 w-full px-4 py-2 text-center leading-snug sm:w-auto"
          >
            <span className="min-w-0 wrap-anywhere whitespace-normal">
              {activeTab === "ready-made" ? "Explore Projects" : "Request a Custom Project"}
            </span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
