import { PDFDocument, rgb, type PDFFont, type PDFPage } from "npm:pdf-lib@1.17.1";
import fontkit from "npm:@pdf-lib/fontkit@1.1.1";
import type { Contact, DeliveryAddress, GatewayMode, Quote } from "../_shared/commerce-types.ts";
import { logoMarkPaths } from "../_shared/levup-logo.ts";

type ReceiptSnapshot = {
  pricing: Quote & {
    seller: { name: string; address?: string; taxId?: string; supportEmail?: string };
  };
  contact: Contact;
  billing: (DeliveryAddress & { business?: string; taxId?: string }) | null;
  paymentReference: string;
  paidAt: string;
  mode: GatewayMode;
};
type ReceiptRecord = { number: number; issued_at: string; snapshot: ReceiptSnapshot };

const color = (hex: string) =>
  rgb(
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  );
const alloy = color("#203735");
const volt = color("#E56B3F");
const mineral = color("#F1F2EC");
const muted = color("#556765");
const white = rgb(1, 1, 1);
const width = 595.28,
  height = 841.89,
  margin = 39,
  inner = width - 2 * margin;
const rupees = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const money = (value: number) => rupees.format(value / 100);
const date = (value: string) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));

function wrap(font: PDFFont, value: string, size: number, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.trim().split(/\s+/)) {
    const combined = line ? line + " " + word : word;
    if (font.widthOfTextAtSize(combined, size) <= max) {
      line = combined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const character of word) {
      if (font.widthOfTextAtSize(line + character, size) > max && line) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function buildReceipt(
  orderId: string,
  { number, issued_at, snapshot }: ReceiptRecord,
) {
  const bytes = await Promise.all([
    Deno.readFile(new URL("./fonts/IBMPlexSans.ttf", import.meta.url)),
    Deno.readFile(new URL("./fonts/Manrope.ttf", import.meta.url)),
  ]);
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [body, heading] = await Promise.all(
    bytes.map((font) => doc.embedFont(font, { subset: true })),
  );
  const documentNumber = "LPR-" + String(number).padStart(7, "0");
  const sandbox = snapshot.mode === "sandbox";
  doc.setTitle("LevUp Projects | " + documentNumber);
  doc.setAuthor("LevUp Projects");
  doc.setCreationDate(new Date(issued_at));
  doc.setModificationDate(new Date(issued_at));
  const { pricing, contact, billing, paymentReference } = snapshot;
  let page: PDFPage = doc.addPage([width, height]);
  let y = height - margin;
  const text = (value: string, x: number, at: number, size = 10, font = body, ink = alloy) =>
    page.drawText(value, { x, y: at, size, font, color: ink });
  const write = (value: string, x: number, max: number, size = 10, font = body, ink = alloy) => {
    for (const line of wrap(font, value, size, max)) {
      text(line, x, y, size, font, ink);
      y -= size + 4;
    }
  };
  function newPage(first: boolean) {
    if (!first) page = doc.addPage([width, height]);
    y = height - margin;
    page.drawRectangle({ x: margin, y: y - 65, width: inner, height: 65, color: alloy });
    page.drawRectangle({ x: margin, y: y - 65, width: 3, height: 65, color: volt });
    for (const path of logoMarkPaths)
      page.drawSvgPath(path.d, {
        x: margin + 16,
        y: y - 12,
        scale: 0.83,
        color: color(path.fill),
        opacity: path.fillOpacity,
      });
    text("LevUp Projects", margin + 59, y - 26, 18, heading, white);
    text(
      sandbox ? "SANDBOX PAYMENT RECEIPT" : "PAYMENT RECEIPT",
      margin + 60,
      y - 45,
      9,
      body,
      mineral,
    );
    text(documentNumber, width - margin - 112, y - 29, 12, heading, white);
    text(date(issued_at), width - margin - 112, y - 45, 9, body, mineral);
    y -= first ? 88 : 83;
  }
  newPage(true);
  write("Order " + orderId, margin, inner, 10, heading);
  write("Issued by " + pricing.seller.name, margin, inner, 11, heading);
  for (const detail of [
    pricing.seller.address,
    pricing.seller.taxId && "GSTIN " + pricing.seller.taxId,
  ]) {
    if (detail) write(detail, margin, inner, 9, body, muted);
  }
  y -= 6;
  write("Billed to", margin, inner, 11, heading);
  write(
    [billing?.business, billing?.recipient ?? contact.name, contact.email]
      .filter(Boolean)
      .join(" · "),
    margin,
    inner,
  );
  if (billing)
    write(
      [
        billing.line1,
        billing.line2,
        billing.landmark,
        billing.city,
        billing.region,
        billing.pin,
        "India",
      ]
        .filter(Boolean)
        .join(", "),
      margin,
      inner,
      9,
      body,
      muted,
    );
  if (billing?.taxId) write("GSTIN " + billing.taxId, margin, inner, 9, body, muted);
  y -= 9;

  const columns = [124, 65, 93, 36, 67, 61, inner - 446];
  const headings = [
    "Project",
    "Edition",
    "Delivery",
    "Qty",
    "Unit (INR)",
    "Tax (INR)",
    "Line (INR)",
  ];
  function tableHeader() {
    page.drawRectangle({ x: margin, y: y - 21, width: inner, height: 21, color: alloy });
    let x = margin;
    headings.forEach((item, i) => {
      text(item, x + 6, y - 14, 8, heading, white);
      x += columns[i];
    });
    y -= 21;
  }
  tableHeader();
  pricing.items.forEach((line, index) => {
    const cells = [
      line.projectTitle + " · " + line.projectId,
      line.packageName,
      line.deliveryMethodLabel,
      String(line.quantity),
      money(line.unitPricePaise),
      money(line.taxPaise),
      money(line.lineTotalPaise),
    ].map((cell, i) => wrap(body, cell, 9, columns[i] - 12));
    const rowHeight = Math.max(...cells.map((value) => value.length)) * 12 + 11;
    if (y - rowHeight < 112) {
      newPage(false);
      tableHeader();
    }
    if (index % 2 === 0)
      page.drawRectangle({
        x: margin,
        y: y - rowHeight,
        width: inner,
        height: rowHeight,
        color: mineral,
      });
    let x = margin;
    cells.forEach((cell, i) => {
      cell.forEach((piece, j) => text(piece, x + 6, y - 13 - j * 12, 9));
      x += columns[i];
    });
    y -= rowHeight;
  });
  if (y < 277) newPage(false);
  y -= 14;
  const totals: [string, number][] = [
    ["Edition subtotal", pricing.editionPaise],
    ["Hardware supplements", pricing.hardwarePaise],
    ["Shipping", pricing.shippingPaise],
    [pricing.taxMode === "included" ? "Tax included" : "Tax", pricing.taxPaise],
  ];
  totals.forEach(([label, value]) => {
    text(label, margin + inner - 232, y, 10, body, muted);
    const amount = money(value);
    text(amount, width - margin - body.widthOfTextAtSize(amount, 10), y, 10);
    y -= 16;
  });
  page.drawLine({
    start: { x: margin + inner - 232, y: y + 6 },
    end: { x: width - margin, y: y + 6 },
    color: volt,
    thickness: 1,
  });
  text("Paid total (INR)", margin + inner - 232, y - 9, 12, heading);
  const total = money(pricing.totalPaise);
  text(total, width - margin - heading.widthOfTextAtSize(total, 12), y - 9, 12, heading);
  y -= 39;
  write("Payment confirmed by Cashfree on " + date(snapshot.paidAt), margin, inner, 11, heading);
  write("Payment reference " + paymentReference, margin, inner, 9, body, muted);
  if (pricing.seller.supportEmail)
    write("Support " + pricing.seller.supportEmail, margin, inner, 9, body, muted);
  write(
    sandbox
      ? "Sandbox test document. No real payment was collected."
      : "Payment receipt. Keep this document for your records.",
    margin,
    inner,
    9,
    body,
    muted,
  );
  const pages = doc.getPages();
  pages.forEach((sheet, index) => {
    sheet.drawLine({
      start: { x: margin, y: 46 },
      end: { x: width - margin, y: 46 },
      color: volt,
      thickness: 0.8,
    });
    sheet.drawText("LevUp Projects  /  " + documentNumber, {
      x: margin,
      y: 30,
      size: 8,
      font: body,
      color: muted,
    });
    sheet.drawText(String(index + 1) + " / " + String(pages.length), {
      x: width - margin - 25,
      y: 30,
      size: 8,
      font: body,
      color: muted,
    });
  });
  return new Uint8Array(await doc.save());
}
