import { FileCode, GraduationCap, Headphones, Package } from "lucide-react";
import { Container } from "@/components/ui/Container";

const assurances = [
  {
    icon: FileCode,
    title: "Source Code & Documentation",
    body: "See which source files and guides your package includes.",
  },
  {
    icon: Package,
    title: "Digital & Hardware Delivery",
    body: "Check whether your project is a download, a hardware kit, or both.",
  },
  {
    icon: Headphones,
    title: "Technical Support & Revisions",
    body: "See how long support lasts and how many revisions you get.",
  },
  {
    icon: GraduationCap,
    title: "Student Friendly",
    body: "Find a build that fits your course and skill level.",
  },
];

export function BenefitStrip() {
  return (
    <section aria-labelledby="benefit-strip-title" className="bg-mineral pt-5 sm:pt-6">
      <Container>
        <div className="section-reveal grid overflow-hidden rounded-xl border border-alloy bg-alloy text-white shadow-panel xl:grid-cols-[12rem_minmax(0,1fr)]">
          <div className="flex items-center gap-3 bg-alloy-deep bg-linear-to-br from-alloy-soft/45 to-transparent px-4 py-4 sm:px-5 xl:flex-col xl:items-start xl:justify-center xl:py-6">
            <span className="h-0.5 w-6 shrink-0 rounded-full bg-volt" aria-hidden="true" />
            <h2
              id="benefit-strip-title"
              className="text-lg leading-tight font-extrabold tracking-tight text-balance text-white sm:text-xl xl:text-2xl"
            >
              Know before you order
            </h2>
          </div>
          <ul className="grid min-w-0 gap-px border-t border-white/12 bg-white/12 sm:grid-cols-2 xl:grid-cols-4 xl:border-t-0 xl:border-l">
            {assurances.map(({ icon: Icon, title, body }) => (
              <li
                key={title}
                className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-3.5 bg-alloy px-4 py-3.5 sm:px-5 xl:block xl:py-5"
              >
                <span className="grid size-9 place-items-center rounded-lg border border-white/15 bg-white/6 text-[#ffc3a8]">
                  <Icon aria-hidden="true" className="size-[1.125rem]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 xl:mt-3">
                  <h3 className="text-[0.9375rem] leading-snug font-bold text-white">{title}</h3>
                  <p className="mt-1 text-sm leading-snug text-mineral/85">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
