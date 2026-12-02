import "./custom-project-layout.css";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Code2,
  Cpu,
  Download,
  FileText,
  Layers,
  Paperclip,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/auth/auth-context";
import { authEntry } from "@/auth/auth-navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { howItWorksHref } from "@/data/navigation";
import {
  ACCEPTED_ATTACHMENT_EXTENSIONS,
  budgetRangeOptions,
  buildWorkspaceBrief,
  clearCustomProjectDraft,
  eligibleDeliverablesFor,
  emptyCustomProjectForm,
  formatFileSize,
  loadCustomProjectDraft,
  parseCustomProjectUrlPrefill,
  saveCustomProjectDraft,
  purposeOptions,
  timelineOptions,
  todayIsoDate,
  validateAttachmentCandidate,
  validateBriefStep,
  type CustomProjectFieldErrors,
  type CustomProjectFormState,
  type ProjectClassification,
} from "@/custom-project/custom-project-state";
import { cn } from "@/lib/cn";
import { to } from "@/lib/routes";

const disciplines = [
  { value: "hardware", label: "Hardware", icon: Cpu },
  { value: "software", label: "Software", icon: Code2 },
  { value: "hybrid", label: "Hybrid", icon: Layers },
] as const;
const stages = ["Your idea", "Requirements", "Planning", "Contact & review"];
const compactStages = ["Idea", "Specs", "Plan", "Review"];
const stageDescriptions = [
  "Give the project a working title and describe the outcome you want.",
  "Share what you know. We can recommend an approach for any details you leave blank.",
  "Tell us your timeline and purpose. Add a budget, files, or deliverables if you have them.",
  "Check your brief and confirm how we should contact you.",
];
const ideaExamples = {
  hardware: {
    title: "Soil moisture alarm",
    build: "A battery-powered sensor that sounds an alarm when the soil is dry.",
    problem: "I need to know when the seedlings need watering.",
  },
  software: {
    title: "Workshop inventory tracker",
    build: "A web app that records which tools have been borrowed and when they are due back.",
    problem: "We lose track of tools when several teams share the workshop.",
  },
  hybrid: {
    title: "Remote plant watering system",
    build:
      "A sensor and pump that water plants when the soil dries out, with a dashboard to check their status.",
    problem: "I can’t check or water the plants when I’m away.",
  },
};
const controlClass =
  "brief-control mt-1.5 block min-h-11 w-full min-w-0 rounded-md border border-alloy/25 bg-white px-3 py-2.5 text-base leading-snug text-alloy placeholder:text-muted/80 aria-invalid:border-red-700 sm:text-sm";
type BriefText = {
  [K in keyof CustomProjectFormState]: CustomProjectFormState[K] extends string ? K : never;
}[keyof CustomProjectFormState];

const hardwareFields = [
  ["components", "Components", "Mechanical parts, power supplies, actuators"],
  ["controllers", "Controllers", "Arduino, ESP32, Raspberry Pi"],
  ["sensors", "Sensors or modules", "Moisture sensor, camera, GPS"],
  ["powerRequirements", "Power requirements", "Battery, USB, mains"],
  ["installationLimitations", "Size or installation limits", "Fits inside an existing enclosure"],
  [
    "hardwareSpecs",
    "Hardware specifications",
    "Dimensions, power, environment or operating limits",
  ],
] as const;
const softwareFields = [
  ["techStack", "Technology preferences", "Preferred languages, frameworks or tools"],
  ["integrations", "Integrations", "APIs, databases or connected services"],
] as const;

function BriefField({
  field,
  label,
  value,
  error,
  placeholder,
  multiline,
  required = false,
  type = "text",
  onChange,
}: {
  field: BriefText;
  label: string;
  value: string;
  error?: string;
  placeholder?: string;
  multiline?: boolean;
  required?: boolean;
  type?: string;
  onChange: (field: BriefText, value: string) => void;
}) {
  const id = field === "expectedFunctionality" ? "cp-functionality" : "cp-" + field;
  const props = {
    id,
    value,
    placeholder,
    maxLength:
      field === "title"
        ? 160
        : field === "contactName"
          ? 100
          : field === "contactPhone"
            ? 25
            : multiline
              ? 3000
              : 500,
    "aria-invalid": Boolean(error),
    "aria-required": required || undefined,
    "aria-describedby": error ? id + "-error" : undefined,
    className: controlClass,
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-volt-text">
            *
          </span>
        )}
      </label>
      {multiline ? (
        <textarea {...props} rows={2} onChange={(event) => onChange(field, event.target.value)} />
      ) : (
        <input {...props} type={type} onChange={(event) => onChange(field, event.target.value)} />
      )}
      {error && (
        <p id={id + "-error"} className="mt-1 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

function focusBriefContent(target: HTMLElement | null, scrollArea: HTMLDivElement | null) {
  if (!target) return;
  target.focus({ preventScroll: true });
  if (scrollArea && getComputedStyle(scrollArea).overflowY === "auto") {
    scrollArea.scrollTo({ top: 0, behavior: "instant" });
  } else {
    target.scrollIntoView({ block: "start", behavior: "instant" });
  }
}

export function CustomProjectPage() {
  const { state: customer } = useAuth();
  const account = customer.status === "signed-in" ? customer.user : null;
  const [form, setForm] = useState<CustomProjectFormState>(() => {
    const saved = loadCustomProjectDraft(window.localStorage)?.state;
    const prefill = parseCustomProjectUrlPrefill(window.location.search);
    return { ...emptyCustomProjectForm, ...prefill, ...saved };
  });
  const [files, setFiles] = useState<File[]>([]);
  const [draftSave, setDraftSave] = useState<{
    form: CustomProjectFormState;
    saved: boolean;
  } | null>(null);
  const [fileError, setFileError] = useState("");
  const [errors, setErrors] = useState<CustomProjectFieldErrors>({});
  const [step, setStep] = useState(() => {
    const resume = new URLSearchParams(window.location.search).get("resume") === "review";
    return resume && [0, 2].every((index) => !Object.keys(validateBriefStep(form, index)).length)
      ? 3
      : 0;
  });
  const [sending, setSending] = useState(false);
  const [savedBrief, setSavedBrief] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState<string | null>(null);
  const confirmed = referenceNumber !== null;
  const [sendError, setSendError] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [pdfPending, setPdfPending] = useState(false);
  const [pdfError, setPdfError] = useState(false);
  const [contactEdited, setContactEdited] = useState(false);
  const request = useRef<{ id: string; owner: string } | null>(null);
  const submitting = useRef(false);
  const briefBody = useRef<HTMLDivElement>(null);
  const stageHeading = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const title = document.title;
    document.title = "Custom Engineering Project Request — LevUp Projects";
    return () => {
      document.title = title;
    };
  }, []);

  useEffect(() => {
    if (savedBrief || (!form.title && !form.requirements && !form.expectedFunctionality)) return;
    const timer = window.setTimeout(() => {
      const saved = Boolean(saveCustomProjectDraft(window.localStorage, form));
      setDraftSave({ form, saved });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [form, savedBrief]);

  useEffect(() => {
    if (step > 0 || confirmed) focusBriefContent(stageHeading.current, briefBody.current);
  }, [step, confirmed]);

  function updateField<K extends keyof CustomProjectFormState>(
    field: K,
    value: CustomProjectFormState[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function changeDiscipline(discipline: ProjectClassification) {
    updateField("classification", discipline);
    setErrors({});
  }

  function addFiles(selection: FileList | null) {
    if (!selection?.length) return;
    const next = [...files];
    setFileError("");
    for (const file of selection) {
      const problem = validateAttachmentCandidate(file, next.length);
      if (problem) {
        setFileError(problem);
        break;
      }
      next.push(file);
    }
    setFiles(next);
  }

  function moveTo(index: number) {
    setErrors({});
    setStep(index);
    if (index === 0)
      requestAnimationFrame(() => focusBriefContent(stageHeading.current, briefBody.current));
  }

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const current = step === 3 ? { ...form, contactName } : form;
    const problems = validateBriefStep(current, step);
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      requestAnimationFrame(() => {
        const firstInvalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
        if (firstInvalid?.closest("details")) firstInvalid.closest("details")!.open = true;
        firstInvalid?.focus();
      });
      return;
    }
    if (step === 3) void submit(current);
    else moveTo(step + 1);
  }

  async function submit(current: CustomProjectFormState) {
    if (!account || submitting.current || confirmed) return;
    for (const index of [0, 2, 3]) {
      const problems = validateBriefStep(current, index);
      if (Object.keys(problems).length) {
        setStep(index);
        setErrors(problems);
        requestAnimationFrame(() =>
          formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
        );
        return;
      }
    }
    request.current ??= { id: crypto.randomUUID(), owner: account.id };
    if (request.current.owner !== account.id) {
      setSendError("Sign back in to the account that started this request before retrying.");
      return;
    }
    submitting.current = true;
    setAttempted(true);
    setSending(true);
    setSendError("");
    let briefExists = savedBrief;
    try {
      const { submitBrief, uploadBriefReferences } = await import("@/workspace/repository");
      const reference = await submitBrief(
        current,
        request.current.id,
        files.map((file) => file.name),
      );
      briefExists = true;
      setSavedBrief(true);
      clearCustomProjectDraft(window.localStorage);
      if (files.length) await uploadBriefReferences(account.id, request.current.id, files);
      setReferenceNumber(reference);
    } catch {
      setSendError(
        briefExists
          ? "Your brief is saved. We couldn’t confirm all reference files. Retry to finish attaching them."
          : "We couldn’t confirm your request. Retry to check and finish the same submission.",
      );
    } finally {
      setSending(false);
      submitting.current = false;
    }
  }

  function signInHref() {
    const params = new URLSearchParams(window.location.search);
    params.set("resume", "review");
    return authEntry("/login", "/custom-project?" + params);
  }

  async function exportBrief() {
    if (pdfPending) return;
    setPdfError(false);
    setPdfPending(true);
    try {
      const { downloadBriefPdf, downloadStoredBriefPdf } =
        await import("@/custom-project/brief-pdf");
      if (confirmed && account && request.current) {
        await downloadStoredBriefPdf(account.id, request.current.id, account.email);
      } else {
        await downloadBriefPdf({
          ...buildWorkspaceBrief(
            { ...form, contactName },
            files.map((file) => file.name),
          ),
          contactEmail: account?.email,
        });
      }
    } catch {
      setPdfError(true);
    } finally {
      setPdfPending(false);
    }
  }

  const hasHardware = form.classification !== "software";
  const hasSoftware = form.classification !== "hardware";
  const example = ideaExamples[form.classification] ?? ideaExamples.software;
  const hasDraft =
    !savedBrief && Boolean(form.title || form.requirements || form.expectedFunctionality);
  const draftStatus =
    draftSave?.form !== form ? "saving" : draftSave.saved ? "saved" : "unavailable";
  const draftLabel = {
    saving: "Saving text draft…",
    saved: "Text draft saved on this device",
    unavailable: "Text draft storage unavailable",
  }[draftStatus];
  const compactDraftLabel = {
    saving: "Saving…",
    saved: "Draft saved",
    unavailable: "Save unavailable",
  }[draftStatus];
  const { specification } = buildWorkspaceBrief(form);
  const details = specification.briefDetails;
  const contactName =
    contactEdited || form.contactName
      ? form.contactName
      : typeof account?.user_metadata.full_name === "string"
        ? account.user_metadata.full_name.trim()
        : "";
  const reviewRows = [
    ["Discipline", disciplines.find(({ value }) => value === form.classification)?.label],
    ["Your idea", specification.requirements],
    ["Problem to solve", specification.expectedFunctionality],
    ["Intended users", details.intendedUsers],
    ["Hardware functionality", details.hardwareFunction],
    ["Software functionality", details.softwareFunction],
    ["Required features", details.softwareFeatures],
    ["Hardware requirements", specification.hardwareSpecs],
    ["Power", details.powerRequirements],
    ["Installation limits", details.installationLimitations],
    ["Software requirements", specification.techStack],
    ["Connection technology", details.communicationTechnology],
    ["Expected timeline", timelineOptions.find(([value]) => value === form.timelineChoice)?.[1]],
    ["Requested date", specification.targetDeliveryDate],
    ["Project purpose", details.projectPurpose],
    ["Budget", specification.budgetRange],
    ["Deliverables", specification.deliverables.join(", ")],
    ["Reference link", details.referenceUrl],
    ["Reference files", files.map((file) => file.name).join(", ")],
    ["Additional instructions", details.additionalInstructions],
    ["Academic context", specification.academicContext],
    ["Engineering guidance", form.guidance ? "Requested" : ""],
  ];

  function field(
    key: BriefText,
    label: string,
    options: { placeholder?: string; multiline?: boolean; type?: string; required?: boolean } = {},
  ) {
    return (
      <BriefField
        key={key}
        field={key}
        label={label}
        value={form[key]}
        error={errors[key]}
        onChange={updateField}
        {...options}
      />
    );
  }

  function select(
    key: BriefText,
    label: string,
    options: readonly (readonly [string, string])[],
    placeholder?: string,
  ) {
    const required = key === "timelineChoice" || key === "projectPurpose";
    return (
      <div className="min-w-0">
        <label htmlFor={"cp-" + key} className="text-sm font-semibold">
          {label}
          {required && (
            <span aria-hidden="true" className="ml-1 text-volt-text">
              *
            </span>
          )}
        </label>
        <select
          id={"cp-" + key}
          className={controlClass}
          value={form[key]}
          aria-invalid={Boolean(errors[key])}
          aria-required={required || undefined}
          aria-describedby={errors[key] ? "cp-" + key + "-error" : undefined}
          onChange={(event) => updateField(key, event.target.value)}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {errors[key] && (
          <p id={"cp-" + key + "-error"} className="mt-1 text-sm text-red-800">
            {errors[key]}
          </p>
        )}
      </div>
    );
  }

  return (
    <Container className="custom-development-layout grid items-start gap-5 pb-9 pt-5 sm:gap-6 sm:pt-7 lg:gap-8 xl:gap-12">
      <div className="custom-development-intro min-w-0 overflow-hidden rounded-xl border border-alloy/15 bg-white shadow-card">
        <div className="brief-intro-heading">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-x-2 text-sm text-mineral/75"
          >
            <a className="underline-offset-4 hover:underline" href={to("/")}>
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="font-semibold text-mineral">
              Custom development
            </span>
          </nav>
          <h1 className="brief-page-title max-w-[17ch] font-display font-extrabold text-white">
            Plan your custom build.
          </h1>
          <p className="mt-2 max-w-[35ch] text-sm leading-relaxed text-mineral/85 sm:text-base lg:mt-3">
            Tell us what you want to build. We’ll review your brief and propose a scope and quote.
          </p>
        </div>
        <div className="brief-intro-photo hidden lg:block" aria-hidden="true" />
        <div className="brief-intro-note hidden items-start gap-3 lg:flex">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-volt-tint text-volt-text">
            <FileText className="size-[1.125rem]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-extrabold text-alloy">Before you start</h2>
            <p className="mt-1 text-sm leading-snug text-pretty text-muted">
              A rough idea is enough. Sketches and links are optional.
            </p>
            <a
              href={to(howItWorksHref)}
              className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-volt-text underline-offset-4 hover:underline"
            >
              How LevUp projects work <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <section
        aria-labelledby="brief-heading"
        className="custom-brief-panel min-w-0 rounded-xl border border-line bg-white text-alloy shadow-card"
      >
        <header className="brief-header shrink-0 border-b border-line px-3 py-1 sm:px-6">
          <h2 id="brief-heading" className="sr-only">
            Project brief
          </h2>
          <ol
            aria-label="Request progress"
            className="brief-progress grid grid-cols-4 gap-1 sm:gap-2"
          >
            {stages.map((label, index) => {
              const complete = index < step || confirmed;
              const current = index === step && !confirmed;
              const content = (
                <>
                  <span className="brief-step-number" aria-hidden="true">
                    {complete ? <Check className="size-3.5" /> : index + 1}
                  </span>
                  <span className="sr-only sm:not-sr-only">{label}</span>
                  <span className="sm:hidden" aria-hidden="true">
                    {compactStages[index]}
                  </span>
                </>
              );
              return (
                <li
                  key={label}
                  aria-current={current ? "step" : undefined}
                  data-complete={complete || undefined}
                  className="brief-progress-step"
                >
                  {complete && !attempted && !confirmed ? (
                    <button
                      type="button"
                      aria-label={`Edit ${label.toLowerCase()}`}
                      className="brief-step-label hover:bg-mineral"
                      onClick={() => moveTo(index)}
                    >
                      {content}
                    </button>
                  ) : (
                    <span className="brief-step-label">{content}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </header>
        <div
          ref={briefBody}
          role="region"
          aria-label="Project brief fields"
          tabIndex={0}
          className="custom-brief-body min-h-0 min-w-0 px-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-volt-text sm:px-6"
        >
          <form
            id="custom-brief-form"
            ref={formRef}
            noValidate
            onSubmit={advance}
            className="space-y-4"
            aria-label="Project requirements"
          >
            <div key={confirmed ? "confirmed" : step} className="brief-stage space-y-4">
              <div className="flex flex-col items-start justify-between gap-2 sm:flex-row">
                <div className="min-w-0 space-y-1">
                  <h3
                    ref={stageHeading}
                    tabIndex={-1}
                    className="scroll-mt-16 font-display text-lg font-extrabold tracking-tight sm:text-xl"
                  >
                    {confirmed
                      ? "Request received"
                      : [
                          "Tell us about your idea",
                          "Project requirements",
                          "Project planning",
                          "Contact & review",
                        ][step]}
                  </h3>
                  {!confirmed && (
                    <p className="text-sm leading-relaxed text-muted">{stageDescriptions[step]}</p>
                  )}
                </div>
                {step === 3 && (!attempted || confirmed) && (
                  <Button
                    variant="outline"
                    disabled={pdfPending}
                    size="md"
                    className="min-h-11 shrink-0 px-3"
                    onClick={() => void exportBrief()}
                  >
                    <Download className="size-4 shrink-0" aria-hidden="true" />
                    {pdfPending
                      ? "Preparing PDF..."
                      : confirmed
                        ? "Download brief PDF"
                        : "Download draft PDF"}
                  </Button>
                )}
              </div>
              {step === 3 && pdfError && (
                <p className="text-sm text-red-800" role="alert">
                  Could not download the PDF. Try again.
                </p>
              )}
              {step === 0 && (
                <>
                  <fieldset>
                    <legend className="text-sm font-semibold">Project discipline</legend>
                    <div className="mt-2 grid grid-cols-3 gap-1.5 sm:gap-2">
                      {disciplines.map(({ value, label, icon: Icon }) => (
                        <label
                          key={value}
                          className={cn(
                            "brief-discipline relative grid min-h-16 min-w-0 cursor-pointer content-start gap-1 rounded-lg border px-2 py-2 text-xs font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-volt-text sm:px-3 sm:text-sm",
                            form.classification === value
                              ? "border-volt-text bg-volt-tint text-alloy"
                              : "border-line bg-white text-alloy hover:border-alloy/35 hover:bg-mineral/60",
                          )}
                        >
                          <input
                            type="radio"
                            name="discipline"
                            value={value}
                            checked={form.classification === value}
                            onChange={() => changeDiscipline(value)}
                            className="absolute inset-0 size-full cursor-pointer opacity-0"
                          />
                          <span className="flex items-center justify-between gap-1">
                            <Icon className="size-4 shrink-0" aria-hidden="true" />
                            {form.classification === value && (
                              <Check
                                className="size-3.5 shrink-0 text-copper-ink"
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          <span>
                            {label}
                            {value === "hybrid" && (
                              <small className="sr-only text-xs font-normal text-muted sm:not-sr-only sm:block">
                                {" "}
                                (Hardware + Software)
                              </small>
                            )}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {field("title", "Project title", {
                    placeholder: example.title,
                    required: true,
                  })}
                  {field("requirements", "What do you want to build?", {
                    multiline: true,
                    required: true,
                    placeholder: example.build,
                  })}
                  {field("expectedFunctionality", "What problem should it solve?", {
                    multiline: true,
                    required: true,
                    placeholder: example.problem,
                  })}
                  <details className="brief-disclosure">
                    <summary className="brief-disclosure-heading">
                      Intended users or reference link (optional)
                      <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
                    </summary>
                    <div className="brief-optional-fields space-y-3 px-3 pb-3">
                      {field("intendedUsers", "Who will use it?")}
                      {field("referenceUrl", "Reference link", {
                        type: "url",
                        placeholder: "https://example.com",
                      })}
                    </div>
                  </details>
                </>
              )}
              {step === 1 && (
                <>
                  {hasHardware &&
                    field("hardwareFunction", "What should the hardware do?", {
                      multiline: true,
                      placeholder: hasSoftware
                        ? "Read soil moisture and control the pump."
                        : "Detect dry soil and sound an alarm.",
                    })}
                  {hasSoftware &&
                    field("softwareFunction", "What should the software do?", {
                      multiline: true,
                      placeholder: hasHardware
                        ? "Show sensor readings and pump status."
                        : "Track borrowed tools, returns, and overdue items.",
                    })}
                  {hasHardware &&
                    hasSoftware &&
                    field("communication", "How should the hardware and software work together?", {
                      multiline: true,
                      placeholder: "Send sensor readings to a dashboard.",
                    })}
                  {hasSoftware &&
                    select(
                      "platform",
                      "Preferred platform (optional)",
                      [
                        ["not-sure", "Not sure"],
                        ["web", "Web"],
                        ["mobile", "Mobile"],
                        ["desktop", "Desktop"],
                      ],
                      "Choose a platform",
                    )}
                  <details className="brief-disclosure">
                    <summary className="brief-disclosure-heading">
                      Technical preferences (optional)
                      <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
                    </summary>
                    <div className="brief-optional-fields px-3 pb-3">
                      <p className="mb-3 text-sm text-muted">
                        Add any parts, size limits, tools or connections you already know about.
                      </p>
                      {hasSoftware && (
                        <details className="mb-3 text-sm text-muted">
                          <summary className="min-h-9 cursor-pointer content-center font-medium">
                            What is an integration?
                          </summary>
                          <p>
                            An integration connects your project to another service, such as a
                            database, payment provider or messaging app.
                          </p>
                        </details>
                      )}
                      <div className="grid gap-3 sm:grid-cols-2">
                        {hasHardware &&
                          hardwareFields.map(([key, label, placeholder]) =>
                            field(key, label, { placeholder }),
                          )}
                        {hasSoftware &&
                          softwareFields.map(([key, label, placeholder]) =>
                            field(key, label, { placeholder }),
                          )}
                        {hasSoftware &&
                          field("softwareFeatures", "Required features (optional)", {
                            placeholder: "Reports, login, export or notifications",
                          })}
                        {hasHardware &&
                          hasSoftware &&
                          field("communicationTechnology", "Preferred connection", {
                            placeholder: "Bluetooth, Wi-Fi or USB",
                          })}
                      </div>
                    </div>
                  </details>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-mineral/60 px-3 py-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={form.guidance}
                      onChange={(event) => updateField("guidance", event.target.checked)}
                      className="size-4 shrink-0 accent-alloy"
                    />
                    <span>Not sure - let the engineering team recommend.</span>
                  </label>
                </>
              )}
              {step === 2 && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {select(
                      "timelineChoice",
                      "Expected timeline",
                      timelineOptions,
                      "Select a timeline",
                    )}
                    {select(
                      "projectPurpose",
                      "Project purpose",
                      purposeOptions.map((value) => [value, value] as const),
                      "Select a purpose",
                    )}
                    {form.timelineChoice === "specific-date" && (
                      <div className="min-w-0">
                        <label htmlFor="cp-date" className="text-sm font-semibold">
                          Preferred date
                          <span aria-hidden="true" className="ml-1 text-volt-text">
                            *
                          </span>
                        </label>
                        <input
                          id="cp-date"
                          type="date"
                          min={todayIsoDate()}
                          value={form.targetDeliveryDate}
                          onChange={(event) =>
                            updateField("targetDeliveryDate", event.target.value)
                          }
                          className={controlClass}
                          aria-invalid={Boolean(errors.targetDeliveryDate)}
                          aria-required="true"
                          aria-describedby={errors.targetDeliveryDate ? "cp-date-error" : undefined}
                        />
                        {errors.targetDeliveryDate && (
                          <p id="cp-date-error" className="mt-1 text-sm text-red-800">
                            {errors.targetDeliveryDate}
                          </p>
                        )}
                      </div>
                    )}
                    {select(
                      "budgetRange",
                      "Budget (optional)",
                      budgetRangeOptions.map(
                        ({ value, label }) =>
                          [
                            value,
                            value === "estimate-requested" ? "Need a quotation" : label,
                          ] as const,
                      ),
                    )}
                  </div>
                  <fieldset className="grid gap-x-3 gap-y-1 sm:grid-cols-2">
                    <legend className="mb-2 text-sm font-semibold">Deliverables (optional)</legend>
                    {eligibleDeliverablesFor(form.classification).map(({ id, label }) => (
                      <label
                        key={id}
                        className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-2 text-sm hover:bg-mineral has-checked:bg-volt-tint"
                      >
                        <input
                          type="checkbox"
                          className="size-4 shrink-0 accent-alloy"
                          checked={form.deliverables.includes(id)}
                          onChange={(event) =>
                            updateField(
                              "deliverables",
                              event.target.checked
                                ? [...form.deliverables, id]
                                : form.deliverables.filter((value) => value !== id),
                            )
                          }
                        />
                        {label}
                      </label>
                    ))}
                  </fieldset>
                  {field("additionalInstructions", "Additional instructions (optional)", {
                    multiline: true,
                  })}
                  <div>
                    <div className="brief-upload">
                      <input
                        id="cp-files"
                        type="file"
                        multiple
                        accept={ACCEPTED_ATTACHMENT_EXTENSIONS.join(",")}
                        aria-describedby="cp-files-hint"
                        aria-labelledby="cp-files-label"
                        className="sr-only"
                        onChange={(event) => {
                          addFiles(event.target.files);
                          event.currentTarget.value = "";
                        }}
                      />
                      <label
                        htmlFor="cp-files"
                        className="flex cursor-pointer flex-wrap items-center justify-between gap-2 p-3"
                      >
                        <span className="flex min-w-0 flex-1 items-start gap-2">
                          <Paperclip
                            size={16}
                            className="mt-0.5 shrink-0 text-copper-ink"
                            aria-hidden="true"
                          />
                          <span>
                            <span id="cp-files-label" className="block text-sm font-semibold">
                              Reference files (optional)
                            </span>
                            <span id="cp-files-hint" className="mt-0.5 block text-xs text-muted">
                              PDF, PNG, JPEG, TXT or CSV. Up to five files, 10 MB each.
                            </span>
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className="shrink-0 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-alloy"
                        >
                          Choose files
                        </span>
                      </label>
                    </div>
                    {fileError && (
                      <p role="alert" className="mt-1 text-sm text-red-800">
                        {fileError}
                      </p>
                    )}
                    {files.length > 0 && (
                      <ul className="mt-2 space-y-1.5">
                        {files.map((file, index) => (
                          <li
                            key={index}
                            className="flex items-center justify-between gap-3 rounded-md bg-mineral px-2 text-sm"
                          >
                            <span className="min-w-0 wrap-anywhere">
                              {file.name}{" "}
                              <small className="text-muted">{formatFileSize(file.size)}</small>
                            </span>
                            <button
                              type="button"
                              aria-label={"Remove " + file.name}
                              className="grid size-11 shrink-0 place-items-center"
                              onClick={() => {
                                setFiles(files.filter((_, slot) => slot !== index));
                                setFileError("");
                              }}
                            >
                              <X size={16} aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
              {step === 3 &&
                (confirmed ? (
                  <div className="space-y-4">
                    <p className="flex items-start gap-3 rounded-lg border border-line bg-mineral/60 p-3 text-sm leading-relaxed">
                      <Check className="mt-0.5 size-5 shrink-0 text-alloy" aria-hidden="true" />
                      We received your brief{files.length ? " and reference files" : ""}. We will
                      review your requirements before preparing a quotation.
                    </p>
                    <p className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line px-3 py-2.5 text-sm">
                      <span>Request reference</span>
                      <strong className="font-mono text-copper-ink">
                        LU-REQ-{referenceNumber}
                      </strong>
                    </p>
                  </div>
                ) : (
                  <>
                    {account ? (
                      <fieldset disabled={attempted} className="grid gap-3">
                        <div className="rounded-lg border border-line bg-mineral/60 p-3 text-sm wrap-anywhere">
                          <span className="block text-xs text-muted">Account email</span>
                          <strong>{account.email}</strong>
                        </div>
                        <BriefField
                          field="contactName"
                          label="Contact name"
                          value={contactName}
                          placeholder="Your name"
                          required
                          error={errors.contactName}
                          onChange={(key, value) => {
                            setContactEdited(true);
                            updateField(key, value);
                          }}
                        />
                        {field("contactPhone", "Contact number (optional)", { type: "tel" })}
                      </fieldset>
                    ) : (
                      <div className="rounded-lg border border-line bg-mineral/60 p-3 text-sm">
                        <p className="font-semibold">Sign in to send your brief</p>
                        <p className="mt-1 leading-relaxed text-muted">
                          Your text draft stays on this device. Add reference files again after
                          signing in.
                        </p>
                      </div>
                    )}
                    <details open className="brief-disclosure">
                      <summary className="brief-disclosure-heading">
                        <span className="min-w-0 wrap-anywhere">Review {form.title}</span>
                        <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
                      </summary>
                      <dl className="divide-y divide-line px-3 pb-2">
                        {reviewRows.map(
                          ([label, value]) =>
                            value && (
                              <div
                                key={label}
                                className="grid gap-1 py-2 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]"
                              >
                                <dt className="font-semibold">{label}</dt>
                                <dd className="wrap-anywhere whitespace-pre-line text-muted">
                                  {value}
                                </dd>
                              </div>
                            ),
                        )}
                      </dl>
                    </details>
                    <p className="text-sm text-muted">
                      We will review feasibility, timing and cost before we send a quotation.
                    </p>
                    {sendError && (
                      <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-900">
                        {sendError}
                      </p>
                    )}
                    {savedBrief && sendError && (
                      <a
                        className="text-sm font-semibold text-volt-text underline"
                        href={to("/dashboard/custom-requests")}
                      >
                        Open saved request
                      </a>
                    )}
                  </>
                ))}
            </div>
          </form>
        </div>
        <footer className="brief-footer flex shrink-0 items-center justify-between gap-1.5 border-t border-line px-2 py-1 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            {!attempted && step > 0 && (
              <Button
                variant="ghost"
                className="shrink-0 gap-1 px-1.5 text-sm sm:gap-2 sm:px-2"
                onClick={() => moveTo(step - 1)}
              >
                <ArrowLeft className="size-3.5 sm:size-4" aria-hidden="true" /> Back
              </Button>
            )}
            {hasDraft && (
              <p
                role="status"
                className="flex min-w-0 items-center gap-1 text-xs leading-tight text-muted"
              >
                {draftStatus === "saved" && (
                  <Check
                    className="hidden size-3.5 shrink-0 text-success sm:block"
                    aria-hidden="true"
                  />
                )}
                <span className="sr-only sm:not-sr-only">{draftLabel}</span>
                <span className="sm:hidden" aria-hidden="true">
                  {compactDraftLabel}
                </span>
              </p>
            )}
          </div>
          <div className="ml-auto shrink-0">
            {confirmed ? (
              <ButtonLink
                href={to("/dashboard/custom-requests")}
                className="px-2.5 text-sm sm:px-4"
              >
                View my custom requests
              </ButtonLink>
            ) : step < 3 ? (
              <Button form="custom-brief-form" type="submit" className="px-2.5 text-sm sm:px-4">
                Continue <ArrowRight size={16} aria-hidden="true" />
              </Button>
            ) : account ? (
              <Button
                form="custom-brief-form"
                type="submit"
                disabled={sending}
                className="px-2.5 text-sm sm:px-4"
              >
                {sending ? "Submitting..." : sendError ? "Retry submission" : "Submit request"}
              </Button>
            ) : (
              <>
                <ButtonLink
                  href={signInHref()}
                  onClick={() => saveCustomProjectDraft(window.localStorage, form)}
                  className="px-2.5 text-sm sm:px-4"
                >
                  Sign in to submit
                </ButtonLink>
              </>
            )}
          </div>
        </footer>
      </section>
    </Container>
  );
}
