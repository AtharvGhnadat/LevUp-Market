import { logoMarkPaths, logoMarkViewBox } from "@/components/brand/logo-mark";
import { statusLabel } from "@/workspace/model";
import type { Content, TDocumentDefinitions } from "pdfmake/interfaces";
import { classificationOptions, timelineOptions } from "./custom-project-state";

const alloy = "#203735";
const mineral = "#F1F2EC";
const volt = "#E56B3F";
const muted = "#50605D";

const logoMarkSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
  logoMarkViewBox +
  '">' +
  logoMarkPaths
    .map(
      ({ d, fill, fillOpacity }) =>
        '<path d="' + d + '" fill="' + fill + '" fill-opacity="' + (fillOpacity ?? 1) + '"/>',
    )
    .join("") +
  "</svg>";

export type BriefDocument = {
  title: string;
  category: string;
  specification: unknown;
  reference?: string | null;
  submittedAt?: string;
  status?: string;
  contactEmail?: string;
};

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function list(value: unknown) {
  return Array.isArray(value) ? value.map(text).filter(Boolean) : [];
}

function section(title: string, entries: [string, unknown][]): Content[] {
  const rows = entries.flatMap(([label, value]): Content[] => {
    const body = text(value);
    return body
      ? [
          { text: label, style: "label", headlineLevel: 2 },
          { text: body, style: "value" },
        ]
      : [];
  });
  return rows.length ? [{ text: title, style: "section", headlineLevel: 1 }, ...rows] : [];
}

export function buildBriefDocument(brief: BriefDocument): TDocumentDefinitions {
  const spec = object(brief.specification);
  const details = object(spec.briefDetails);
  const submitted = Boolean(brief.submittedAt);
  const date = brief.submittedAt ? new Date(brief.submittedAt) : null;
  const discipline =
    classificationOptions.find(({ value }) => value === spec.classification)?.label ?? "";
  const timeline = timelineOptions.find(([value]) => value === details.timelineChoice)?.[1];
  const fileNames = list(details.referenceFiles);

  return {
    info: {
      title: "LevUp Projects | " + brief.title,
      subject: "Custom engineering project brief",
      author: "LevUp Projects",
    },
    pageSize: "A4",
    pageMargins: [44, 75, 44, 56],
    watermark: {
      text: submitted ? "LEVUP PROJECTS" : "DRAFT",
      color: alloy,
      opacity: 0.075,
      fontSize: 64,
      bold: true,
    },
    defaultStyle: { font: "Roboto", fontSize: 10.5, color: alloy, lineHeight: 1.2 },
    header: {
      margin: [44, 18, 44, 0],
      stack: [
        {
          columnGap: 9,
          columns: [
            { svg: logoMarkSvg, width: 26, height: 29 },
            {
              margin: [0, 2, 0, 0],
              stack: [
                {
                  text: [
                    { text: "LevUp ", color: alloy },
                    { text: "Projects", color: "#A44E1A" },
                  ],
                  bold: true,
                  fontSize: 14,
                },
                { text: "Engineering Projects & Development", color: muted, fontSize: 7.5 },
              ],
            },
            {
              text: "CUSTOM DEVELOPMENT",
              alignment: "right",
              fontSize: 8,
              color: muted,
              characterSpacing: 1,
              margin: [0, 8, 0, 0],
            },
          ],
        },
        {
          margin: [0, 8, 0, 0],
          canvas: [
            { type: "line", x1: 0, y1: 0, x2: 507, y2: 0, lineWidth: 0.5, lineColor: "#BDC7C1" },
          ],
        },
      ],
    },
    footer: (page, total) => ({
      margin: [44, 8, 44, 0],
      stack: [
        {
          canvas: [{ type: "line", x1: 0, y1: 0, x2: 507, y2: 0, lineWidth: 0.6, lineColor: volt }],
        },
        {
          margin: [0, 7, 0, 0],
          columns: [
            {
              text: submitted
                ? brief.reference || "Submitted project brief"
                : "Draft project brief",
              fontSize: 8.5,
              color: muted,
            },
            { text: page + " / " + total, alignment: "right", fontSize: 8.5, color: muted },
          ],
        },
      ],
    }),
    content: [
      {
        text: submitted ? "SUBMITTED PROJECT BRIEF" : "DRAFT PROJECT BRIEF",
        fontSize: 9,
        bold: true,
        characterSpacing: 1,
      },
      { text: brief.title, style: "title" },
      {
        table: {
          widths: ["*"],
          body: [
            [
              {
                text: [
                  {
                    text: submitted ? brief.reference || "Submitted" : "Draft - not submitted",
                    bold: true,
                  },
                  ...(date && Number.isFinite(date.valueOf())
                    ? [
                        {
                          text:
                            "\n" +
                            new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date),
                        },
                      ]
                    : []),
                  ...(brief.status ? [{ text: "\nStatus: " + brief.status }] : []),
                ],
                fillColor: mineral,
                margin: [8, 7, 8, 7],
              },
            ],
          ],
        },
        layout: "noBorders",
      },
      ...section("Project overview", [
        ["Discipline", discipline],
        ["Category", brief.category !== discipline ? brief.category : ""],
        ["What you want to build", spec.requirements],
        ["Problem to solve", spec.expectedFunctionality],
        ["Intended users", details.intendedUsers],
        ["Based on catalog project", spec.referenceProjectSlug],
        ["Request type", spec.requestKind === "change-quote" ? "Modification request" : ""],
      ]),
      ...section("Engineering requirements", [
        ["Hardware functionality", details.hardwareFunction],
        ["Hardware preferences", spec.hardwareSpecs],
        ["Power requirements", details.powerRequirements],
        ["Installation limitations", details.installationLimitations],
        ["Software functionality", details.softwareFunction],
        ["Required features", details.softwareFeatures],
        ["Software and integration preferences", spec.techStack],
        ["Connection technology", details.communicationTechnology],
        ["Engineering guidance", details.guidance === true ? "Requested" : ""],
      ]),
      ...section("Planning and deliverables", [
        ["Expected timeline", timeline],
        ["Preferred date", spec.targetDeliveryDate],
        ["Project purpose", details.projectPurpose],
        ["Budget", spec.budgetRange],
        ["Deliverables", list(spec.deliverables).join("\n")],
        ["Academic context", spec.academicContext],
        ["Additional instructions", details.additionalInstructions],
      ]),
      ...section("References", [
        ["Reference link", details.referenceUrl],
        ["Reference file names", fileNames.length ? fileNames.join("\n") : ""],
      ]),
      ...section("Contact", [
        ["Contact name", details.contactName],
        ["Contact email", brief.contactEmail],
        ["Contact number", details.contactPhone],
      ]),
      {
        text: submitted
          ? "LevUp will review feasibility, scope and timing before issuing a quotation. Reference files are stored separately from this document."
          : "This copy is for your records. Sign in and submit your brief to start the review. Price and timing will be confirmed in a quotation.",
        color: muted,
        margin: [0, 16, 0, 0],
        fontSize: 9,
      },
    ],
    styles: {
      title: { fontSize: 27, bold: true, margin: [0, 5, 0, 13] },
      section: { fontSize: 14, bold: true, margin: [0, 14, 0, 6] },
      label: { fontSize: 9, bold: true, margin: [0, 3, 0, 2] },
      value: { margin: [0, 0, 0, 5] },
    },
    pageBreakBefore: (current, container) =>
      Boolean(current.headlineLevel) && container.getFollowingNodesOnPage().length === 0,
  };
}

export async function downloadBriefPdf(brief: BriefDocument) {
  const [{ default: pdfMake }, { default: fonts }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);
  pdfMake.addVirtualFileSystem(fonts);
  const suffix =
    brief.reference?.replace(/[^a-z0-9-]/gi, "") || (brief.submittedAt ? "submitted" : "draft");
  await pdfMake
    .createPdf(buildBriefDocument(brief))
    .download("LevUp-Project-Brief-" + suffix + ".pdf");
}

export async function downloadStoredBriefPdf(owner: string, id: string, contactEmail?: string) {
  const { loadRequestBrief } = await import("@/workspace/repository");
  const row = await loadRequestBrief(owner, id);
  await downloadBriefPdf({
    title: row.title,
    category: row.category,
    specification: row.specification,
    reference: row.reference_number ? "LU-REQ-" + row.reference_number : null,
    submittedAt: row.created_at,
    status: statusLabel(row.status),
    contactEmail,
  });
}
