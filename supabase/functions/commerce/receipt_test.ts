import { PDFDocument } from "npm:pdf-lib@1.17.1";
import type { Quote } from "../_shared/commerce-types.ts";
import { buildReceipt } from "./receipt.ts";

Deno.test("receipt renders A4 with 25 items and with a title taller than one page", async () => {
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
  const record = {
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
      mode: "sandbox" as const,
    },
  };
  const id = "LP-00000000000040008000000000000001";
  const bytes = await buildReceipt(id, record);
  const pdf = await PDFDocument.load(bytes);
  const { width, height } = pdf.getPage(0).getSize();
  if (
    pdf.getTitle() !== "LevUp Projects | LPR-0000042" ||
    pdf.getSubject() !== "Cashfree sandbox payment receipt" ||
    pdf.getPageCount() < 2 ||
    Math.abs(width - 595.28) > 0.1 ||
    Math.abs(height - 841.89) > 0.1
  ) {
    throw new Error("Unexpected receipt title, pagination, or paper dimensions.");
  }
  const digital: Quote["items"][number] = {
    ...line,
    deliveryMethod: "digital",
    deliveryMethodLabel: "Digital deliverables",
    requiresShippingAddress: false,
    deliveryFeePaise: 0,
    taxPaise: 0,
    lineTotalPaise: line.unitPricePaise,
  };
  const production = await buildReceipt(id, {
    ...record,
    snapshot: {
      ...record.snapshot,
      mode: "production",
      pricing: {
        ...record.snapshot.pricing,
        items: [digital],
        editionPaise: digital.unitPricePaise,
        totalPaise: digital.unitPricePaise,
        hardwarePaise: 0,
        shippingPaise: 0,
        taxPaise: 0,
        shippingTaxPaise: 0,
        taxBps: 0,
        taxMode: "not_charged",
        requiresShipping: false,
      },
    },
  });
  const productionPdf = await PDFDocument.load(production);
  if (
    productionPdf.getPageCount() !== 1 ||
    productionPdf.getSubject() !== "Verified Cashfree payment receipt"
  ) {
    throw new Error(
      "A single verified real-payment receipt should fit one page and identify its payment mode.",
    );
  }
  const longTitle = await buildReceipt(id, {
    ...record,
    snapshot: {
      ...record.snapshot,
      pricing: {
        ...record.snapshot.pricing,
        items: [{ ...line, projectTitle: "Telemetry controller documentation ".repeat(60) }],
      },
    },
  });
  if ((await PDFDocument.load(longTitle)).getPageCount() < 2) {
    throw new Error("A project title taller than one page must continue on another page.");
  }
});
