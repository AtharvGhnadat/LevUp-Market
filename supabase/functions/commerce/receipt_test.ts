import { PDFDocument } from "npm:pdf-lib@1.17.1";
import type { Quote } from "../_shared/commerce-types.ts";
import { buildReceipt } from "./receipt.ts";

Deno.test("receipt renders the branded A4 document and paginates 25 line items", async () => {
  const line: Quote["items"][number] = {
    projectId: "PRJ-FIXTURE",
    projectSlug: "fixture-project",
    projectTitle: "Long engineering project title with embedded Linux, robotics and control",
    packageId: "00000000-0000-4000-8000-000000000001",
    packageName: "Elite",
    deliveryMethod: "hybrid",
    deliveryMethodLabel: "Digital files and hardware kit",
    deliveryEstimate: "Example dispatch timeline",
    requiresShippingAddress: true,
    quantity: 1,
    unitPricePaise: 123456,
    deliveryFeePaise: 10101,
    taxPaise: 24040,
    lineTotalPaise: 157597,
  };
  const quote: Quote = {
    items: Array.from({ length: 25 }, (_, i) => ({ ...line, projectId: "PRJ-" + i })),
    currency: "INR",
    editionPaise: 25 * line.unitPricePaise,
    hardwarePaise: 25 * line.deliveryFeePaise,
    taxMode: "added",
    taxBps: 1800,
    taxPaise: 25 * line.taxPaise + 1800,
    shippingTaxPaise: 1800,
    shippingPaise: 10000,
    totalPaise: 25 * line.lineTotalPaise + 11800,
    requiresShipping: true,
    serviceable: true,
  };
  const date = "2026-12-01T12:00:00Z";
  const bytes = await buildReceipt("LP-00000000000040008000000000000001", {
    number: 42,
    issued_at: date,
    snapshot: {
      pricing: {
        ...quote,
        seller: { name: "LevUp Projects", supportEmail: "support@example.invalid" },
      },
      contact: { name: "S. Sample", email: "fixture@example.invalid", phone: "9876500000" },
      billing: null,
      paymentReference: "8765432",
      paidAt: date,
      mode: "sandbox",
    },
  });
  const pdf = await PDFDocument.load(bytes);
  const { width, height } = pdf.getPage(0).getSize();
  if (
    pdf.getTitle() !== "LevUp Projects | LPR-0000042" ||
    pdf.getPageCount() < 2 ||
    Math.abs(width - 595.28) > 0.1 ||
    Math.abs(height - 841.89) > 0.1
  ) {
    throw new Error("Unexpected receipt title, pagination, or paper dimensions.");
  }
});
