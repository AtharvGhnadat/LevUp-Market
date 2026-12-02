import { PDFDocument, rgb, type PDFFont } from "npm:pdf-lib@1.17.1";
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
const inkVolt = color("#98451A");
const lineColor = color("#D6DDD8");
const paidInk = color("#1C5D44");
const paidTint = color("#DFEEE2");
const voltTint = color("#F8EAE0");
const copper = color("#A44A20");
const blueprint = color("#B4C8BE");
const white = rgb(1, 1, 1);
const width = 595.28,
  height = 841.89,
  margin = 30,
  inner = width - 2 * margin;
const rupees = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const money = (value: number) => "₹" + rupees.format(value / 100);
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
  doc.setSubject(
    sandbox ? "Cashfree sandbox payment receipt" : "Verified Cashfree payment receipt",
  );
  doc.setAuthor("LevUp Projects");
  doc.setCreationDate(new Date(issued_at));
  doc.setModificationDate(new Date(issued_at));
  const { pricing, contact, billing, paymentReference } = snapshot;
  const right = width - margin;
  const footerBottom = 24;
  const support = pricing.seller.supportEmail
    ? wrap(body, pricing.seller.supportEmail, 8.5, 212)
    : [];
  const footerHeight = Math.max(48, 26 + support.length * 11);
  const contentFloor = footerBottom + footerHeight + 15;
  let page = doc.addPage([width, height]);
  let y = height - margin;
  const text = (value: string, x: number, at: number, size = 10, font = body, ink = alloy) =>
    page.drawText(value, { x, y: at, size, font, color: ink });
  const alignRight = (
    value: string,
    edge: number,
    at: number,
    size = 10,
    font = body,
    ink = alloy,
  ) => text(value, edge - font.widthOfTextAtSize(value, size), at, size, font, ink);
  const rule = (at: number, left = margin, end = right, ink = lineColor, thickness = 0.6) =>
    page.drawLine({ start: { x: left, y: at }, end: { x: end, y: at }, color: ink, thickness });
  function rectangle(x: number, top: number, w: number, h: number, fill: typeof alloy) {
    page.drawRectangle({ x, y: top - h, width: w, height: h, color: fill });
  }
  function block(values: (string | undefined)[], x: number, top: number, max: number, size = 9) {
    for (const value of values) {
      if (!value) continue;
      for (const line of wrap(body, value, size, max)) {
        text(line, x, top, size);
        top -= size + 4;
      }
    }
    return top;
  }

  const sandboxLabel = "SANDBOX PAYMENT RECEIPT";
  const continuationTop = height - margin - 59;
  function brand(x: number, top: number, size: number, dark = false) {
    const scale = size / 25;
    for (const path of logoMarkPaths) {
      page.drawSvgPath(path.d, {
        x,
        y: top,
        scale: scale * 0.79,
        color: color(path.fill),
        opacity: path.fillOpacity,
      });
    }
    const wordmarkX = x + 39 * scale;
    const firstWord = "LevUp ";
    const baseline = top - 22 * scale;
    text(firstWord, wordmarkX, baseline, size, heading, dark ? white : alloy);
    text(
      "Projects",
      wordmarkX + heading.widthOfTextAtSize(firstWord, size),
      baseline,
      size,
      heading,
      dark ? volt : copper,
    );
  }

  function schematic(x: number, top: number) {
    // An isometric circuit platform drawn in the same geometry as the LevUp mark.
    for (const path of [
      "M3 58 61 25 117 56 61 88ZM3 58v21l58 32 56-32V56M61 88v23",
      "M15 45 61 19 104 43M23 77 23 93M89 79v19M61 13v14M117 45v10M2 91l59 34 66-36",
      "M37 54 60 41 83 53 60 66ZM37 54v9l23 13 23-13V53M60 66v10",
      "M48 54l12-7 12 7-12 7ZM44 51l-5-3M51 47l-5-3M70 46l5-3M77 50l5-3",
    ]) {
      page.drawSvgPath(path, { x, y: top, scale: 0.92, borderColor: blueprint, borderWidth: 0.72 });
    }
    page.drawSvgPath("M9 66v-5l5-3M111 50v-5l-5-3M63 114l6-4", {
      x,
      y: top,
      scale: 0.92,
      borderColor: volt,
      borderWidth: 1,
    });
  }

  const top = height - margin;
  brand(margin, top, 21);
  text("Engineering Projects & Development", margin + 33, top - 31, 8.4, body, muted);
  schematic(margin + 253, top - 18);
  text("PAYMENT RECEIPT", margin, top - 65, 9, heading);
  text("Order Receipt", margin, top - 101, 32, heading);
  const metadataX = right - 124;
  page.drawLine({
    start: { x: metadataX, y: top - 58 },
    end: { x: metadataX, y: top - 112 },
    color: volt,
    thickness: 1.25,
  });
  text("Receipt number", metadataX + 12, top - 65, 8.5, body, muted);
  text(documentNumber, metadataX + 12, top - 81, 12, heading);
  text("Issue date", metadataX + 12, top - 97, 8.5, body, muted);
  text(date(issued_at), metadataX + 12, top - 111, 10.5, heading);

  const sellerBottom = block(
    [
      pricing.seller.name !== "LevUp Projects" ? pricing.seller.name : undefined,
      pricing.seller.address,
      pricing.seller.taxId && "GSTIN " + pricing.seller.taxId,
    ],
    margin,
    top - 119,
    inner / 2 - 15,
  );
  const bannerTop = Math.min(top - 145, sellerBottom - 4);
  rectangle(margin, bannerTop, inner, 38, mineral);
  rectangle(margin + 8, bannerTop - 8, 147, 22, paidTint);
  page.drawCircle({ x: margin + 20, y: bannerTop - 19, size: 6.4, color: paidInk });
  page.drawSvgPath("M0 3l2.4 2.4L7 0", {
    x: margin + 16.5,
    y: bannerTop - 16.5,
    borderColor: white,
    borderWidth: 1,
  });
  text(
    sandbox ? "Test payment successful" : "Payment successful",
    margin + 31,
    bannerTop - 22.5,
    9.5,
    heading,
    paidInk,
  );
  text("Verified by Cashfree", margin + 166, bannerTop - 22.5, 9.5, heading);
  if (sandbox) {
    rectangle(right - 167, bannerTop - 8, 159, 22, voltTint);
    alignRight(sandboxLabel, right - 16, bannerTop - 22.5, 8.5, heading, inkVolt);
  }
  y = bannerTop - 63;

  function continuePage() {
    page = doc.addPage([width, height]);
    brand(margin, top, 15);
    alignRight(
      sandbox ? sandboxLabel : "ORDER RECEIPT",
      right,
      top - 10,
      8.5,
      heading,
      sandbox ? inkVolt : alloy,
    );
    alignRight(documentNumber, right, top - 26, 11, heading);
    rule(top - 40, margin, right, volt, 0.85);
    y = continuationTop;
  }

  const columnGap = 24;
  const detailWidth = (inner - columnGap) / 2;
  const detailRight = margin + detailWidth + columnGap;
  text("BILLED TO", margin, y, 10, heading);
  text("ORDER DETAILS", detailRight, y, 10, heading);
  const billedToBottom = block(
    [
      billing?.business,
      billing?.recipient ?? contact.name,
      billing
        ? [
            billing.line1,
            billing.line2,
            billing.landmark,
            billing.city,
            billing.region,
            billing.pin,
            "India",
          ]
            .filter(Boolean)
            .join(", ")
        : undefined,
      contact.email,
      billing?.phone || contact.phone,
      billing?.taxId && "GSTIN " + billing.taxId,
    ],
    margin,
    y - 17,
    detailWidth,
  );
  let recordY = y - 17;
  for (const [label, value] of [
    ["Order ID", orderId],
    ["Payment reference", paymentReference],
    ["Paid on", date(snapshot.paidAt)],
    ["Payment method", sandbox ? "Cashfree (sandbox)" : "Cashfree"],
  ]) {
    const labelWidth = 80;
    text(label, detailRight, recordY, 8.5, body, muted);
    recordY =
      block(
        [value],
        detailRight + labelWidth,
        recordY,
        detailWidth - labelWidth,
        label === "Order ID" ? 8 : 9,
      ) - 3;
  }
  page.drawLine({
    start: { x: detailRight - columnGap / 2, y: y + 4 },
    end: { x: detailRight - columnGap / 2, y: Math.min(billedToBottom, recordY) + 5 },
    color: lineColor,
    thickness: 0.65,
  });
  y = Math.min(billedToBottom, recordY) - 8;

  const columns = [22, 155, 51, 88, 24, 65, 57, inner - 462];
  const headings = ["#", "Project", "Edition", "Delivery", "Qty", "Unit price", "Tax", "Amount"];
  const tableHeaderHeight = 36;
  function tableHeader(continued: boolean) {
    text(continued ? "PURCHASED ITEMS / CONTINUED" : "PURCHASED ITEMS", margin, y, 10, heading);
    if (!continued) {
      const itemCount = pricing.items.length;
      alignRight(itemCount + (itemCount === 1 ? " item" : " items"), right, y, 8.5, body, muted);
    }
    rectangle(margin, y - 11, inner, 25, alloy);
    let x = margin;
    headings.forEach((label, index) => {
      if (index < 4) text(label, x + 6, y - 27, 8.3, heading, white);
      else alignRight(label, x + columns[index] - 6, y - 27, 8.3, heading, white);
      x += columns[index];
    });
    y -= tableHeaderHeight;
  }

  const totals: [string, number][] = [
    ["Edition subtotal", pricing.editionPaise],
    ["Hardware additions", pricing.hardwarePaise],
    ["Shipping", pricing.shippingPaise],
    [pricing.taxMode === "included" ? "Tax included" : "Tax", pricing.taxPaise],
  ];
  const notes: [string, string][] = [];
  if (sandbox) notes.push(["Sandbox receipt", "This test transaction collected no real payment."]);
  if (pricing.items.some((item) => item.deliveryMethod !== "physical_kit")) {
    notes.push([
      "Digital delivery",
      "Sign in to My Projects to check access to your purchased files.",
    ]);
  }
  if (pricing.requiresShipping) {
    notes.push(["Hardware delivery", "Track your hardware kit in Orders after signing in."]);
  }
  const noteWidth = inner / Math.max(1, notes.length);
  const noteHeight = notes.length
    ? 31 + Math.max(...notes.map(([, value]) => wrap(body, value, 8.5, noteWidth - 24).length)) * 12
    : 0;
  const totalsHeight = 19 + totals.length * 16 + 34 + (noteHeight ? 17 + noteHeight : 0);

  const rows = pricing.items.map((item, index) => {
    const title = wrap(heading, item.projectTitle, 9.5, columns[1] - 12);
    return {
      titleLength: title.length,
      cells: [
        [String(index + 1)],
        title.concat(wrap(body, item.projectId, 8, columns[1] - 12)),
        wrap(heading, item.packageName, 8.4, columns[2] - 14),
        wrap(body, item.deliveryMethodLabel, 8.5, columns[3] - 12),
        [String(item.quantity)],
        [money(item.unitPricePaise)],
        [money(item.taxPaise)],
        [money(item.lineTotalPaise)],
      ],
    };
  });
  const rowLines = ({ cells }: (typeof rows)[number]) =>
    Math.max(...cells.map((cell) => cell.length));
  const lineHeight = 12;
  const rowPadding = 14;
  const rowHeight = (lines: number) => lines * lineHeight + rowPadding;
  const continuedRoom = continuationTop - tableHeaderHeight - contentFloor;
  const firstHeight = rows[0] ? rowHeight(rowLines(rows[0])) : 0;
  const firstBlock =
    firstHeight +
    (rows.length === 2 ? rowHeight(rowLines(rows[1])) : 0) +
    (rows.length <= 2 ? totalsHeight : 0);
  const initialRoom = y - tableHeaderHeight - contentFloor;
  if ((firstBlock <= continuedRoom && firstBlock > initialRoom) || initialRoom < rowHeight(3)) {
    continuePage();
  }
  tableHeader(false);

  rows.forEach(({ cells, titleLength }, index) => {
    const lines = rowLines(rows[index]);
    const remaining = rows.length - index;
    const reserve = remaining === 1 ? totalsHeight : 0;
    const pairHeight =
      remaining === 2 ? rowHeight(lines) + rowHeight(rowLines(rows[index + 1])) + totalsHeight : 0;
    const fullHeight = rowHeight(lines) + reserve;
    const room = y - contentFloor;
    if (
      (fullHeight > room && (fullHeight <= continuedRoom || room < rowHeight(3))) ||
      (pairHeight > room && pairHeight <= continuedRoom)
    ) {
      continuePage();
      tableHeader(true);
    }
    for (let offset = 0; offset < lines;) {
      const capacity = Math.floor((y - contentFloor - rowPadding) / lineHeight);
      const finalCapacity = Math.floor((y - contentFloor - reserve - rowPadding) / lineHeight);
      const left = lines - offset;
      const count = left <= finalCapacity ? left : Math.min(capacity, left - 1);
      const size = rowHeight(count);
      if (index % 2 === 0) rectangle(margin, y, inner, size, mineral);
      let x = margin;
      cells.forEach((cell, column) => {
        if (column > 0) {
          page.drawLine({
            start: { x, y },
            end: { x, y: y - size },
            color: lineColor,
            thickness: 0.45,
          });
        }
        if (column === 2 && offset === 0 && cell.length === 1) {
          rectangle(x + 4, y - 6, heading.widthOfTextAtSize(cell[0], 8.4) + 9, 14, voltTint);
        }
        cell.slice(offset, offset + count).forEach((value, row) => {
          const baseline = y - 16 - row * lineHeight;
          if (column === 1) {
            const isTitle = offset + row < titleLength;
            text(
              value,
              x + 6,
              baseline,
              isTitle ? 9.5 : 8,
              isTitle ? heading : body,
              isTitle ? alloy : muted,
            );
          } else if (column < 4) {
            text(value, x + 6, baseline, column === 2 ? 8.4 : 8.5, column === 2 ? heading : body);
          } else {
            const font = column === 7 ? heading : body;
            const measured = font.widthOfTextAtSize(value, 9);
            const fitted = Math.min(9, (9 * (columns[column] - 12)) / measured);
            alignRight(value, x + columns[column] - 6, baseline, fitted, font);
          }
        });
        x += columns[column];
      });
      y -= size;
      rule(y);
      offset += count;
      if (offset < lines) {
        continuePage();
        tableHeader(true);
      }
    }
  });

  y -= 19;
  const summaryX = right - 258;
  for (const [label, amount] of totals) {
    text(label, summaryX + 11, y, 9.5, body);
    alignRight(money(amount), right - 11, y, 9.5, body);
    rule(y - 5, summaryX + 11, right - 11);
    y -= 16;
  }
  rectangle(summaryX, y + 3, right - summaryX, 34, voltTint);
  rectangle(right - 127, y + 3, 127, 34, copper);
  text("Total paid (INR)", summaryX + 11, y - 19, 11, heading);
  alignRight(money(pricing.totalPaise), right - 10, y - 20, 15, heading, white);
  y -= 31;

  if (notes.length) {
    y -= 17;
    rectangle(margin, y, inner, noteHeight, mineral);
    notes.forEach(([label, value], index) => {
      const x = margin + index * noteWidth;
      text(label, x + 12, y - 17, 9.5, heading);
      block([value], x + 12, y - 31, noteWidth - 24, 8.5);
    });
  }

  const pages = doc.getPages();
  pages.forEach((sheet, index) => {
    page = sheet;
    const footerTop = footerBottom + footerHeight;
    rectangle(margin, footerTop, inner, footerHeight, alloy);
    brand(margin + 12, footerTop - 13, 13, true);
    if (support.length) {
      const supportX = margin + 177;
      text("Customer support", supportX, footerTop - 17, 8, heading, white);
      support.forEach((line, i) => text(line, supportX, footerTop - 30 - i * 11, 8.5, body, white));
    }
    alignRight(documentNumber, right - 12, footerTop - 17, 8.5, heading, white);
    alignRight(
      "Page " + (index + 1) + " / " + pages.length,
      right - 12,
      footerTop - 32,
      8.5,
      body,
      white,
    );
  });
  return new Uint8Array(await doc.save());
}
