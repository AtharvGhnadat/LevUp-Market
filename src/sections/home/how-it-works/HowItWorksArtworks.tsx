import type { SVGProps } from "react";

const ALLOY = "#203735";
const VOLT = "#DE5D28";
const VOLT_LIGHT = "rgba(222, 93, 40, 0.12)";

export function ReadyStep1Artwork(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
      {...props}
    >
      {/* Background blueprint paper layers */}
      <rect
        x="18"
        y="12"
        width="168"
        height="124"
        rx="2"
        transform="rotate(-4 18 12)"
        stroke={ALLOY}
        strokeWidth="1.25"
        strokeDasharray="3 3"
        fill="white"
        fillOpacity="0.4"
      />
      <rect
        x="24"
        y="16"
        width="180"
        height="128"
        rx="3"
        stroke={ALLOY}
        strokeWidth="1.5"
        fill="white"
      />

      {/* Blueprint grid lines on front paper */}
      <line
        x1="36"
        y1="32"
        x2="192"
        y2="32"
        stroke={ALLOY}
        strokeWidth="0.5"
        strokeOpacity="0.15"
      />
      <line
        x1="36"
        y1="52"
        x2="192"
        y2="52"
        stroke={ALLOY}
        strokeWidth="0.5"
        strokeOpacity="0.15"
      />
      <line
        x1="36"
        y1="72"
        x2="192"
        y2="72"
        stroke={ALLOY}
        strokeWidth="0.5"
        strokeOpacity="0.15"
      />
      <line
        x1="36"
        y1="92"
        x2="192"
        y2="92"
        stroke={ALLOY}
        strokeWidth="0.5"
        strokeOpacity="0.15"
      />
      <line
        x1="36"
        y1="112"
        x2="192"
        y2="112"
        stroke={ALLOY}
        strokeWidth="0.5"
        strokeOpacity="0.15"
      />

      {/* Right side technical schematic panels */}
      <rect
        x="154"
        y="24"
        width="40"
        height="34"
        rx="2"
        stroke={ALLOY}
        strokeWidth="1.25"
        fill="#F8F9F6"
      />
      {/* Microchip icon */}
      <rect
        x="166"
        y="34"
        width="16"
        height="14"
        rx="1.5"
        stroke={ALLOY}
        strokeWidth="1.25"
        fill="white"
      />
      <line x1="162" y1="38" x2="166" y2="38" stroke={ALLOY} strokeWidth="1" />
      <line x1="162" y1="44" x2="166" y2="44" stroke={ALLOY} strokeWidth="1" />
      <line x1="182" y1="38" x2="186" y2="38" stroke={ALLOY} strokeWidth="1" />
      <line x1="182" y1="44" x2="186" y2="44" stroke={ALLOY} strokeWidth="1" />
      <line x1="170" y1="30" x2="170" y2="34" stroke={ALLOY} strokeWidth="1" />
      <line x1="178" y1="30" x2="178" y2="34" stroke={ALLOY} strokeWidth="1" />
      <line x1="170" y1="48" x2="170" y2="52" stroke={ALLOY} strokeWidth="1" />
      <line x1="178" y1="48" x2="178" y2="52" stroke={ALLOY} strokeWidth="1" />

      {/* Gear icon */}
      <circle cx="174" cy="74" r="9" stroke={ALLOY} strokeWidth="1.25" fill="none" />
      <circle cx="174" cy="74" r="4" fill={ALLOY} />
      <path
        d="M174 62v3m0 18v3m-9-12h3m18 0h3m-15-6l2 2m10 10l2 2m-14 0l2-2m10-10l2-2"
        stroke={ALLOY}
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Isometric Cube icon */}
      <path
        d="M174 98l12 6.5v13l-12 6.5-12-6.5v-13l12-6.5z"
        stroke={ALLOY}
        strokeWidth="1.25"
        fill="white"
      />
      <path d="M174 111v13m0-13l12-6.5m-12 6.5l-12-6.5" stroke={ALLOY} strokeWidth="1.25" />

      {/* Robotic vehicle blueprint drawing */}
      {/* Left wheel front */}
      <ellipse cx="64" cy="98" rx="7" ry="12" stroke={ALLOY} strokeWidth="1.5" fill="white" />
      <ellipse cx="64" cy="98" rx="4" ry="7" stroke={ALLOY} strokeWidth="1" />
      {/* Left wheel rear */}
      <ellipse cx="124" cy="95" rx="7" ry="12" stroke={ALLOY} strokeWidth="1.5" fill="white" />
      <ellipse cx="124" cy="95" rx="4" ry="7" stroke={ALLOY} strokeWidth="1" />

      {/* Right wheel front */}
      <ellipse cx="88" cy="110" rx="8" ry="13" stroke={ALLOY} strokeWidth="1.75" fill="white" />
      <ellipse cx="88" cy="110" rx="4.5" ry="8" stroke={ALLOY} strokeWidth="1" />
      {/* Right wheel rear */}
      <ellipse cx="146" cy="104" rx="8" ry="13" stroke={ALLOY} strokeWidth="1.75" fill="white" />
      <ellipse cx="146" cy="104" rx="4.5" ry="8" stroke={ALLOY} strokeWidth="1" />

      {/* Chassis Body */}
      <path d="M62 86l64-6 26 12-64 8-26-14z" stroke={ALLOY} strokeWidth="1.5" fill="#F4F4EE" />
      <path
        d="M62 86v5l26 14v-5l-26-14zm90 6v5l-64 8v-5l64-8z"
        stroke={ALLOY}
        strokeWidth="1.25"
        fill={ALLOY}
        fillOpacity="0.1"
      />

      {/* Microcontroller block on chassis */}
      <path
        d="M96 74l20-2 10 5-20 2-10-5z"
        stroke={ALLOY}
        strokeWidth="1.25"
        fill={VOLT}
        fillOpacity="0.15"
      />
      <path
        d="M96 74v6l10 5v-6l-10-5zm30 3v6l-20 2v-6l20-2z"
        stroke={ALLOY}
        strokeWidth="1.25"
        fill={ALLOY}
        fillOpacity="0.08"
      />
      {/* Antenna / sensor */}
      <circle cx="106" cy="67" r="2.5" fill={VOLT} />
      <line x1="106" y1="69.5" x2="106" y2="76" stroke={ALLOY} strokeWidth="1.25" />

      {/* Dimension lines with ticks */}
      <line
        x1="52"
        y1="84"
        x2="52"
        y2="120"
        stroke={ALLOY}
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />
      <line x1="50" y1="84" x2="54" y2="84" stroke={ALLOY} strokeWidth="1" />
      <line x1="50" y1="120" x2="54" y2="120" stroke={ALLOY} strokeWidth="1" />
      <line
        x1="60"
        y1="126"
        x2="152"
        y2="126"
        stroke={ALLOY}
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />
      <line x1="60" y1="124" x2="60" y2="128" stroke={ALLOY} strokeWidth="1" />
      <line x1="152" y1="124" x2="152" y2="128" stroke={ALLOY} strokeWidth="1" />
    </svg>
  );
}

export function ReadyStep2Artwork(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
      {...props}
    >
      {/* Exploded Assembly Layout */}
      {/* Top cover (isometric) */}
      <g transform="translate(48, 18)">
        <path d="M36 0l42 20-36 18-42-20 36-18z" stroke={ALLOY} strokeWidth="1.5" fill="white" />
        <path
          d="M0 18v8l36 18v-8L0 18zm78 20v8l-42 18v-8l42-18z"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill={ALLOY}
          fillOpacity="0.08"
        />
        {/* Ventilation slots on top cover */}
        <line
          x1="30"
          y1="13"
          x2="48"
          y2="22"
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <line
          x1="26"
          y1="16"
          x2="44"
          y2="25"
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <line
          x1="22"
          y1="19"
          x2="40"
          y2="28"
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </g>

      {/* Alignment dashed line */}
      <line x1="84" y1="62" x2="84" y2="76" stroke={ALLOY} strokeWidth="1" strokeDasharray="2 2" />

      {/* Middle layer: PCB Board */}
      <g transform="translate(48, 66)">
        <path d="M36 0l42 20-36 18-42-20 36-18z" stroke={ALLOY} strokeWidth="1.5" fill="#FAFBF9" />
        <path
          d="M0 18v4l36 18v-4L0 18zm78 20v4l-42 18v-4l42-18z"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill={ALLOY}
          fillOpacity="0.12"
        />

        {/* Copper Volt Microchip in center */}
        <path d="M36 10l12 6-10 5-12-6 10-5z" stroke={ALLOY} strokeWidth="1.25" fill={VOLT} />
        {/* PCB circuit traces */}
        <path
          d="M18 16l8 4m-4 5l10 5m20-7l12 6m-6-10l6 3"
          stroke={ALLOY}
          strokeWidth="1"
          strokeLinecap="round"
        />
        <circle cx="26" cy="20" r="1.5" fill={ALLOY} />
        <circle cx="34" cy="30" r="1.5" fill={ALLOY} />
      </g>

      {/* Alignment dashed line */}
      <line
        x1="84"
        y1="108"
        x2="84"
        y2="120"
        stroke={ALLOY}
        strokeWidth="1"
        strokeDasharray="2 2"
      />

      {/* Bottom enclosure base */}
      <g transform="translate(48, 114)">
        <path d="M36 0l42 20-36 18-42-20 36-18z" stroke={ALLOY} strokeWidth="1.5" fill="white" />
        <path
          d="M0 18v10l36 18v-10L0 18zm78 20v10l-42 18v-10l42-18z"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill={ALLOY}
          fillOpacity="0.1"
        />
        {/* Rib lines */}
        <line x1="6" y1="23" x2="6" y2="28" stroke={ALLOY} strokeWidth="1.25" />
        <line x1="12" y1="26" x2="12" y2="31" stroke={ALLOY} strokeWidth="1.25" />
        <line x1="18" y1="29" x2="18" y2="34" stroke={ALLOY} strokeWidth="1.25" />
      </g>

      {/* Right side checklist / package selection tiers */}
      <g transform="translate(162, 42)">
        {/* Item 1 - Checked */}
        <rect
          x="0"
          y="0"
          width="14"
          height="14"
          rx="2.5"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill={VOLT_LIGHT}
        />
        <path
          d="M3.5 7l2.5 3 4.5-5"
          stroke={VOLT}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="20"
          y1="5"
          x2="48"
          y2="5"
          stroke={ALLOY}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="20"
          y1="10"
          x2="38"
          y2="10"
          stroke={ALLOY}
          strokeWidth="1"
          strokeOpacity="0.4"
          strokeLinecap="round"
        />

        {/* Item 2 */}
        <rect
          x="0"
          y="24"
          width="14"
          height="14"
          rx="2.5"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="white"
        />
        <line
          x1="20"
          y1="29"
          x2="44"
          y2="29"
          stroke={ALLOY}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="20"
          y1="34"
          x2="34"
          y2="34"
          stroke={ALLOY}
          strokeWidth="1"
          strokeOpacity="0.4"
          strokeLinecap="round"
        />

        {/* Item 3 */}
        <rect
          x="0"
          y="48"
          width="14"
          height="14"
          rx="2.5"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="white"
        />
        <line
          x1="20"
          y1="53"
          x2="46"
          y2="53"
          stroke={ALLOY}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="20"
          y1="58"
          x2="36"
          y2="58"
          stroke={ALLOY}
          strokeWidth="1"
          strokeOpacity="0.4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function ReadyStep3Artwork(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
      {...props}
    >
      {/* Checkout Window Frame */}
      <rect
        x="30"
        y="24"
        width="180"
        height="114"
        rx="6"
        stroke={ALLOY}
        strokeWidth="1.75"
        fill="white"
      />
      {/* Top window header */}
      <line x1="30" y1="46" x2="210" y2="46" stroke={ALLOY} strokeWidth="1.25" />
      {/* 3 window dots */}
      <circle cx="42" cy="35" r="2.5" fill={ALLOY} />
      <circle cx="50" cy="35" r="2.5" fill={ALLOY} fillOpacity="0.4" />
      <circle cx="58" cy="35" r="2.5" fill={ALLOY} fillOpacity="0.4" />

      {/* Security Padlock on top right */}
      <g transform="translate(182, 14)">
        {/* Padlock shackle */}
        <path
          d="M4 14V8a5 5 0 0 1 10 0v6"
          stroke={ALLOY}
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
        {/* Padlock body */}
        <rect
          x="1"
          y="14"
          width="16"
          height="14"
          rx="2.5"
          stroke={ALLOY}
          strokeWidth="1.5"
          fill="white"
        />
        {/* Keyhole */}
        <circle cx="9" cy="19.5" r="1.75" fill={VOLT} />
        <path d="M8 20.5l-0.5 4h3l-0.5-4z" fill={VOLT} />
      </g>

      {/* Shopping Cart Icon inside window */}
      <g transform="translate(54, 60)">
        <rect
          x="0"
          y="0"
          width="36"
          height="30"
          rx="3"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="#F8F9F6"
        />
        <path
          d="M8 8h3l3.5 11h11l2.5-8H13"
          stroke={ALLOY}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="22" r="1.5" fill={ALLOY} />
        <circle cx="24" cy="22" r="1.5" fill={ALLOY} />
      </g>

      {/* Summary lines */}
      <line
        x1="104"
        y1="65"
        x2="186"
        y2="65"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="104"
        y1="74"
        x2="164"
        y2="74"
        stroke={ALLOY}
        strokeWidth="1.25"
        strokeOpacity="0.35"
        strokeLinecap="round"
      />
      <line
        x1="104"
        y1="83"
        x2="148"
        y2="83"
        stroke={ALLOY}
        strokeWidth="1.25"
        strokeOpacity="0.35"
        strokeLinecap="round"
      />

      {/* Volt Orange Action Button */}
      <rect x="54" y="100" width="132" height="22" rx="4" fill={VOLT} />
      {/* White checkmark in button */}
      <path
        d="M114 110l4 4 8-8"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ReadyStep4Artwork(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
      {...props}
    >
      {/* Document tabs inside folder */}
      {/* Doc 1: PDF Document */}
      <g transform="translate(54, 20)">
        <rect
          x="0"
          y="0"
          width="34"
          height="48"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="white"
        />
        {/* Ribbon / PDF icon */}
        <path
          d="M12 24c0-4 10-4 10 0s-10 4-10 8c4 0 6-6 10-6"
          stroke={VOLT}
          strokeWidth="1.25"
          fill="none"
        />
      </g>

      {/* Doc 2: Source Code */}
      <g transform="translate(82, 14)">
        <rect
          x="0"
          y="0"
          width="34"
          height="54"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="white"
        />
        {/* Code </> mark */}
        <text
          x="17"
          y="32"
          textAnchor="middle"
          fontSize="12"
          fontFamily="monospace"
          fontWeight="bold"
          fill={ALLOY}
        >
          &lt;/&gt;
        </text>
      </g>

      {/* Doc 3: Schematic Document */}
      <g transform="translate(112, 22)">
        <rect
          x="0"
          y="0"
          width="36"
          height="46"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="white"
        />
        {/* Circuit symbol */}
        <circle cx="12" cy="20" r="2" stroke={ALLOY} strokeWidth="1" />
        <circle cx="24" cy="28" r="2" stroke={ALLOY} strokeWidth="1" />
        <path d="M14 20h6v8h4" stroke={ALLOY} strokeWidth="1.25" fill="none" />
      </g>

      {/* Main Delivery Folder */}
      {/* Back tab of folder */}
      <path d="M44 48h40l8 8h92v64H44V48z" stroke={ALLOY} strokeWidth="1.5" fill="#F6F7F3" />

      {/* Front flap of folder */}
      <path d="M38 64h156l-8 56H46L38 64z" stroke={ALLOY} strokeWidth="1.75" fill="white" />

      {/* Prominent Volt Download Arrow */}
      <g transform="translate(108, 76)">
        <line x1="8" y1="0" x2="8" y2="18" stroke={VOLT} strokeWidth="2.5" strokeLinecap="round" />
        <path
          d="M2 13l6 6 6-6"
          stroke={VOLT}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="0" y1="24" x2="16" y2="24" stroke={VOLT} strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* 3 speed slash lines on bottom right */}
      <line
        x1="168"
        y1="108"
        x2="174"
        y2="108"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="171"
        y1="112"
        x2="177"
        y2="112"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="174"
        y1="116"
        x2="180"
        y2="116"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CustomStep1Artwork(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
      {...props}
    >
      {/* Background drafting sheet */}
      <rect
        x="20"
        y="16"
        width="164"
        height="124"
        rx="2"
        transform="rotate(-5 20 16)"
        stroke={ALLOY}
        strokeWidth="1.25"
        strokeDasharray="3 3"
        fill="white"
        fillOpacity="0.4"
      />
      <rect
        x="26"
        y="18"
        width="172"
        height="126"
        rx="3"
        stroke={ALLOY}
        strokeWidth="1.5"
        fill="white"
      />

      {/* Sheet Title: Project Brief */}
      <text
        x="156"
        y="34"
        textAnchor="end"
        fontSize="8"
        fontFamily="sans-serif"
        fontWeight="bold"
        fill={ALLOY}
      >
        Project Brief
      </text>

      {/* Isometric Hardware Unit Drawing */}
      <g transform="translate(48, 56)">
        {/* Top surface */}
        <path d="M26 0l34 16-26 14-34-16 26-14z" stroke={ALLOY} strokeWidth="1.5" fill="#F7F8F4" />
        {/* Front side */}
        <path d="M0 14v18l34 16v-18L0 14z" stroke={ALLOY} strokeWidth="1.25" fill="white" />
        {/* Right side */}
        <path
          d="M60 16v18l-26 14v-18l26-14z"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill={ALLOY}
          fillOpacity="0.08"
        />

        {/* Flanges & screws */}
        <circle cx="2" cy="38" r="1.5" fill={ALLOY} />
        <circle cx="58" cy="40" r="1.5" fill={ALLOY} />

        {/* Top cooling heatsink lines */}
        <line
          x1="20"
          y1="10"
          x2="36"
          y2="18"
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <line
          x1="16"
          y1="13"
          x2="32"
          y2="21"
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <line
          x1="12"
          y1="16"
          x2="28"
          y2="24"
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </g>

      {/* Dimension lines */}
      <line
        x1="42"
        y1="50"
        x2="114"
        y2="50"
        stroke={ALLOY}
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />
      <line x1="42" y1="48" x2="42" y2="52" stroke={ALLOY} strokeWidth="1" />
      <line x1="114" y1="48" x2="114" y2="52" stroke={ALLOY} strokeWidth="1" />

      {/* Requirements Checkbox list on sheet */}
      <g transform="translate(138, 54)">
        <rect
          x="0"
          y="0"
          width="11"
          height="11"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill={VOLT_LIGHT}
        />
        <path
          d="M2.5 5.5l2 2.5 4-4"
          stroke={VOLT}
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="16"
          y1="5.5"
          x2="38"
          y2="5.5"
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        <rect
          x="0"
          y="18"
          width="11"
          height="11"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill={VOLT_LIGHT}
        />
        <path
          d="M2.5 23.5l2 2.5 4-4"
          stroke={VOLT}
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="16"
          y1="23.5"
          x2="34"
          y2="23.5"
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        <rect
          x="0"
          y="36"
          width="11"
          height="11"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="white"
        />
        <line
          x1="16"
          y1="41.5"
          x2="36"
          y2="41.5"
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </g>

      {/* Technical Pencil lying angled across bottom right */}
      <g transform="translate(148, 100) rotate(35)">
        {/* Pencil body */}
        <rect
          x="0"
          y="0"
          width="38"
          height="8"
          rx="1"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill={VOLT}
        />
        {/* Ferrule */}
        <rect x="38" y="0" width="6" height="8" stroke={ALLOY} strokeWidth="1" fill="#DCE1DC" />
        {/* Eraser */}
        <rect
          x="44"
          y="0"
          width="7"
          height="8"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1"
          fill="#E5E7DF"
        />
        {/* Pencil wood cone */}
        <polygon points="0,0 -12,4 0,8" stroke={ALLOY} strokeWidth="1.25" fill="#FAF6EE" />
        {/* Graphite tip */}
        <polygon points="-8,2.7 -12,4 -8,5.3" fill={ALLOY} />
      </g>
    </svg>
  );
}

export function CustomStep2Artwork(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
      {...props}
    >
      {/* Formal Quotation Document */}
      <g transform="translate(48, 14)">
        {/* Sheet with dog-ear corner */}
        <path d="M0 0h114l24 24v106H0V0z" stroke={ALLOY} strokeWidth="1.5" fill="white" />
        {/* Dog-ear fold */}
        <path d="M114 0v24h24" stroke={ALLOY} strokeWidth="1.5" fill="#F2F3ED" />

        {/* Title: Quotation */}
        <text x="14" y="20" fontSize="10" fontFamily="sans-serif" fontWeight="bold" fill={ALLOY}>
          Quotation
        </text>

        {/* Circuit Board Drawing in Quotation */}
        <g transform="translate(14, 34)">
          <rect
            x="0"
            y="0"
            width="56"
            height="42"
            rx="2"
            stroke={ALLOY}
            strokeWidth="1"
            strokeDasharray="2 2"
            fill="#F8F9F5"
          />
          {/* PCB board */}
          <path d="M12 12l22 10-16 8-22-10 16-8z" stroke={ALLOY} strokeWidth="1.25" fill="white" />
          <circle cx="23" cy="22" r="3" fill={VOLT} />
          {/* Dimension arrows */}
          <line x1="8" y1="8" x2="38" y2="8" stroke={ALLOY} strokeWidth="0.75" />
        </g>

        {/* Scope list on right */}
        <g transform="translate(78, 36)">
          <text x="0" y="8" fontSize="8" fontFamily="sans-serif" fontWeight="bold" fill={ALLOY}>
            Scope
          </text>
          <rect
            x="0"
            y="14"
            width="7"
            height="7"
            rx="1.5"
            stroke={ALLOY}
            strokeWidth="1"
            fill={VOLT_LIGHT}
          />
          <line x1="12" y1="17.5" x2="48" y2="17.5" stroke={ALLOY} strokeWidth="1" />

          <rect
            x="0"
            y="24"
            width="7"
            height="7"
            rx="1.5"
            stroke={ALLOY}
            strokeWidth="1"
            fill={VOLT_LIGHT}
          />
          <line x1="12" y1="27.5" x2="44" y2="27.5" stroke={ALLOY} strokeWidth="1" />

          <rect
            x="0"
            y="34"
            width="7"
            height="7"
            rx="1.5"
            stroke={ALLOY}
            strokeWidth="1"
            fill="white"
          />
          <line x1="12" y1="37.5" x2="46" y2="37.5" stroke={ALLOY} strokeWidth="1" />
        </g>

        {/* Quotation Specs summary box at bottom */}
        <g transform="translate(14, 88)">
          <rect
            x="0"
            y="0"
            width="110"
            height="30"
            rx="2"
            stroke={ALLOY}
            strokeWidth="1"
            fill="#FBFBF9"
          />
          <line
            x1="0"
            y1="15"
            x2="110"
            y2="15"
            stroke={ALLOY}
            strokeWidth="0.5"
            strokeOpacity="0.2"
          />

          {/* Row 1: Timeline */}
          <text x="8" y="10" fontSize="7" fontFamily="sans-serif" fill={ALLOY} fillOpacity="0.7">
            Timeline
          </text>
          <text
            x="102"
            y="10"
            textAnchor="end"
            fontSize="7"
            fontFamily="sans-serif"
            fontWeight="bold"
            fill={ALLOY}
          >
            6 weeks
          </text>

          {/* Row 2: Cost */}
          <text x="8" y="24" fontSize="7" fontFamily="sans-serif" fill={ALLOY} fillOpacity="0.7">
            Cost
          </text>
          <text
            x="102"
            y="24"
            textAnchor="end"
            fontSize="7"
            fontFamily="sans-serif"
            fontWeight="bold"
            fill={VOLT}
          >
            $12,480
          </text>
        </g>
      </g>
    </svg>
  );
}

export function CustomStep3Artwork(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
      {...props}
    >
      {/* Laptop screen & body */}
      {/* Screen Frame */}
      <rect
        x="34"
        y="22"
        width="172"
        height="106"
        rx="6"
        stroke={ALLOY}
        strokeWidth="1.75"
        fill="white"
      />
      {/* Screen bezel interior */}
      <rect
        x="42"
        y="30"
        width="156"
        height="88"
        rx="2"
        stroke={ALLOY}
        strokeWidth="1"
        fill="#FAFBF9"
      />
      {/* Web camera */}
      <circle cx="120" cy="26" r="1.5" fill={ALLOY} />

      {/* Screen Content: */}
      {/* Microcontroller on left */}
      <g transform="translate(54, 38)">
        <rect
          x="8"
          y="8"
          width="28"
          height="24"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="white"
        />
        <circle cx="22" cy="20" r="4" fill={VOLT} fillOpacity="0.2" />
        <circle cx="22" cy="20" r="2" fill={VOLT} />
        {/* Pin lines */}
        <line x1="2" y1="14" x2="8" y2="14" stroke={ALLOY} strokeWidth="1" />
        <line x1="2" y1="20" x2="8" y2="20" stroke={ALLOY} strokeWidth="1" />
        <line x1="2" y1="26" x2="8" y2="26" stroke={ALLOY} strokeWidth="1" />
        <line x1="36" y1="14" x2="42" y2="14" stroke={ALLOY} strokeWidth="1" />
        <line x1="36" y1="20" x2="42" y2="20" stroke={ALLOY} strokeWidth="1" />
        <line x1="36" y1="26" x2="42" y2="26" stroke={ALLOY} strokeWidth="1" />
      </g>

      {/* Code snippet lines on right */}
      <g transform="translate(120, 42)">
        <text x="0" y="10" fontSize="9" fontFamily="monospace" fontWeight="bold" fill={ALLOY}>
          &lt;/&gt;
        </text>
        <line
          x1="0"
          y1="18"
          x2="64"
          y2="18"
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <line
          x1="0"
          y1="24"
          x2="52"
          y2="24"
          stroke={ALLOY}
          strokeWidth="1"
          strokeOpacity="0.4"
          strokeLinecap="round"
        />
        <line
          x1="0"
          y1="30"
          x2="58"
          y2="30"
          stroke={ALLOY}
          strokeWidth="1"
          strokeOpacity="0.4"
          strokeLinecap="round"
        />
      </g>

      {/* Development Milestones Track at bottom of screen */}
      <g transform="translate(58, 86)">
        {/* Track line */}
        <line x1="6" y1="8" x2="114" y2="8" stroke={ALLOY} strokeWidth="1.5" />

        {/* Milestone 1: Done */}
        <circle cx="6" cy="8" r="6" fill={VOLT} />
        <path
          d="M4 8l1.5 1.5 3-3"
          stroke="white"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Milestone 2: Done */}
        <circle cx="42" cy="8" r="6" fill={VOLT} />
        <path
          d="M40 8l1.5 1.5 3-3"
          stroke="white"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Milestone 3: Done */}
        <circle cx="78" cy="8" r="6" fill={VOLT} />
        <path
          d="M76 8l1.5 1.5 3-3"
          stroke="white"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Milestone 4: In Progress */}
        <circle cx="114" cy="8" r="6" stroke={ALLOY} strokeWidth="1.5" fill="white" />
      </g>

      {/* Laptop Base */}
      <path d="M20 128h200l-12 8H32l-12-8z" stroke={ALLOY} strokeWidth="1.5" fill="#F0F1EB" />
      {/* Trackpad notch */}
      <rect x="106" y="128" width="28" height="4" rx="1.5" fill={ALLOY} fillOpacity="0.3" />
    </svg>
  );
}

export function CustomStep4Artwork(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
      {...props}
    >
      {/* Background folder with project documentation */}
      <g transform="translate(68, 20)">
        {/* Back folder tab */}
        <path d="M30 20h28l6 6h64v50H30V20z" stroke={ALLOY} strokeWidth="1.25" fill="#F4F5EF" />

        {/* Documents */}
        <rect
          x="42"
          y="8"
          width="24"
          height="34"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="white"
        />
        <path
          d="M50 24c0-3 8-3 8 0s-8 3-8 6c3 0 5-4 8-4"
          stroke={VOLT}
          strokeWidth="1"
          fill="none"
        />

        <rect
          x="62"
          y="4"
          width="26"
          height="38"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="white"
        />
        <text
          x="75"
          y="24"
          textAnchor="middle"
          fontSize="9"
          fontFamily="monospace"
          fontWeight="bold"
          fill={ALLOY}
        >
          &lt;/&gt;
        </text>

        <rect
          x="84"
          y="10"
          width="26"
          height="32"
          rx="2"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill="white"
        />
        <circle cx="94" cy="24" r="1.5" stroke={ALLOY} strokeWidth="1" />
        <path d="M96 24h6v6h4" stroke={ALLOY} strokeWidth="1" fill="none" />

        {/* Front flap of folder */}
        <path d="M26 34h108l-6 40H32l-6-40z" stroke={ALLOY} strokeWidth="1.5" fill="white" />

        {/* Download Arrow */}
        <g transform="translate(74, 44)">
          <line x1="6" y1="0" x2="6" y2="14" stroke={VOLT} strokeWidth="2" strokeLinecap="round" />
          <path
            d="M1 9l5 5 5-5"
            stroke={VOLT}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>

      {/* Foreground Completed Hardware Device Unit */}
      <g transform="translate(36, 68)">
        {/* Top surface */}
        <path d="M36 0l54 22-36 18-54-22 36-18z" stroke={ALLOY} strokeWidth="1.75" fill="#F7F8F4" />
        {/* Front side */}
        <path d="M0 18v28l36 18v-28L0 18z" stroke={ALLOY} strokeWidth="1.75" fill="white" />
        {/* Right side */}
        <path
          d="M90 22v28l-54 18v-28l54-18z"
          stroke={ALLOY}
          strokeWidth="1.75"
          fill={ALLOY}
          fillOpacity="0.08"
        />

        {/* Mounting brackets / tabs */}
        <path d="M-6 40l10 5v4l-10-5v-4z" stroke={ALLOY} strokeWidth="1.25" fill="#E8EAE3" />
        <circle cx="-1" cy="44" r="1.5" fill={ALLOY} />

        <path d="M86 44l10 5v4l-10-5v-4z" stroke={ALLOY} strokeWidth="1.25" fill="#E8EAE3" />
        <circle cx="91" cy="48" r="1.5" fill={ALLOY} />

        {/* Front Panel I/O Ports */}
        {/* Circular Sensor Port */}
        <circle cx="12" cy="34" r="5" stroke={ALLOY} strokeWidth="1.25" fill="#F0F1EB" />
        <circle cx="12" cy="34" r="2.5" fill={ALLOY} />
        <circle cx="12" cy="30.5" r="0.75" fill="white" />

        {/* USB-A / Data Port */}
        <rect
          x="22"
          y="32"
          width="9"
          height="5"
          rx="1"
          stroke={ALLOY}
          strokeWidth="1.25"
          fill={ALLOY}
        />

        {/* Heatsink Fins on top */}
        <line
          x1="26"
          y1="14"
          x2="48"
          y2="23"
          stroke={ALLOY}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="20"
          y1="18"
          x2="42"
          y2="27"
          stroke={ALLOY}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="14"
          y1="22"
          x2="36"
          y2="31"
          stroke={ALLOY}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
