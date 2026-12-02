import { useEffect, useId, useRef, useState } from "react";
import { to } from "@/lib/routes";

export type HeroKitLayer = "pcb" | "sensors" | "code" | "guides";
export type PurposeLayer = "lid" | "pcb" | "posts" | "base";

const ALLOY = "#203735";
const MUTED = "#556765";
const VOLT = "#E56B3F";
const VOLT_DEEP = "#B95B21";
const VOLT_SOFT = "#FBECE5";
const MINERAL = "#F1F2EC";

/* ─── True 30° Isometric Projection Math for Hero Interactive Kit Unboxing ─── */

const COS30 = 0.8660254;
const SIN30 = 0.5;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const subProgress = (t: number, start: number, end: number) =>
  easeOutCubic(clamp01((t - start) / (end - start)));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Pt = readonly [number, number];
type Mat = readonly [number, number, number, number, number, number];

function applyMat([a, b, c, d, tx, ty]: Mat, x: number, y: number): Pt {
  return [a * x + c * y + tx, b * x + d * y + ty];
}

function polyStr(pts: readonly Pt[]): string {
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

const PIN_ROW = Array.from({ length: 12 }, (_, idx) => idx);
const MESH_RING_OFFSETS = [0, 6, 12];

export function HeroExplodedKitArtwork({
  isOpen,
  activeLayer,
  onTogglePin,
  onSelectLayer,
  onSequenceLayer,
}: {
  isOpen: boolean;
  activeLayer: HeroKitLayer | null;
  onTogglePin: () => void;
  onSelectLayer: (layer: HeroKitLayer | null) => void;
  onSequenceLayer?: (layer: HeroKitLayer | null) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const [t, setT] = useState(0);
  const progressRef = useRef(0);
  const target = isOpen ? 1 : 0;

  useEffect(() => {
    let rafId = 0;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      rafId = requestAnimationFrame(() => {
        progressRef.current = target;
        setT(target);
      });
      return () => cancelAnimationFrame(rafId);
    }

    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const current = progressRef.current;
      const diff = target - current;
      if (Math.abs(diff) < 0.002) {
        progressRef.current = target;
        setT(target);
        return;
      }

      // Snappy ~1.3s unbox sequence: shrinks box first, then reveals deliverables one by one
      const rate = target > current ? 0.76 : 1.28;
      const delta = Math.sign(diff) * Math.min(Math.abs(diff), dt * rate);
      const next = current + delta;
      progressRef.current = next;
      setT(next);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  // Report which deliverable is currently emerging so the sidebar index spotlights one by one
  const autoSequenceLayer: HeroKitLayer | null =
    target === 0 || t < 0.19 || t >= 0.99
      ? null
      : t < 0.37
        ? "guides"
        : t < 0.55
          ? "code"
          : t < 0.73
            ? "sensors"
            : "pcb";

  useEffect(() => {
    onSequenceLayer?.(autoSequenceLayer);
  }, [autoSequenceLayer, onSequenceLayer]);

  // Stage 0: Prominent 1.62x sealed box scales down smoothly -> datum while opening 4 flaps
  const stageShift = easeInOutCubic(subProgress(t, 0.0, 0.28));
  const boxScale = lerp(1.62, 1.0, stageShift);
  const innerFlapProgress = subProgress(t, 0.04, 0.25);
  const flapProgress = subProgress(t, 0.07, 0.3);

  // Clean brisk staggered reveal: Manual -> Code -> Sensors -> PCB
  const guideLift = subProgress(t, 0.19, 0.41);
  const guideRay = subProgress(t, 0.34, 0.44);

  const codeLift = subProgress(t, 0.37, 0.59);
  const codeRay = subProgress(t, 0.52, 0.62);

  const sensorLift = subProgress(t, 0.55, 0.77);
  const sensorRay = subProgress(t, 0.7, 0.8);

  const pcbLift = subProgress(t, 0.73, 0.95);
  const pcbRay = subProgress(t, 0.86, 0.98);

  const W = 108;
  const D = 88;
  const H = 86;

  // Interpolate geometric centroid from commanding centered sealed view -> unpacked bottom-left datum
  const boxCenterX = lerp(332, 132.87, stageShift);
  const boxCenterY = lerp(224, 304, stageShift);

  const iso = (u: number, v: number, z: number): Pt => {
    const dx = (u - W / 2 + (v - D / 2)) * COS30;
    const dy = (u - W / 2 - (v - D / 2)) * SIN30 - (z - H / 2);
    return [boxCenterX + dx * boxScale, boxCenterY + dy * boxScale];
  };

  // Floor contact shadow (subtle crisp drafting polygon)
  const floorShadow = [
    iso(0, 0, 0),
    iso(W, 0, 0),
    iso(W, D, 0),
    iso(W + 18, D - 8, 0),
    iso(W + 16, -12, 0),
    iso(10, -10, 0),
  ];

  // Box interior back walls + base cavity
  const backWallU0 = [iso(0, 0, 0), iso(0, D, 0), iso(0, D, H), iso(0, 0, H)];
  const backWallVD = [iso(0, D, 0), iso(W, D, 0), iso(W, D, H), iso(0, D, H)];
  const innerFloor = [iso(0, 0, 2), iso(W, 0, 2), iso(W, D, 2), iso(0, D, 2)];

  // Box exterior front walls
  const frontWallV0 = [iso(0, 0, 0), iso(W, 0, 0), iso(W, 0, H), iso(0, 0, H)];
  const sideWallUW = [iso(W, 0, 0), iso(W, D, 0), iso(W, D, H), iso(W, 0, H)];

  // Flap kinematics (0 deg flat closed seam -> clean open angle without obscuring tiers)
  const outerAngle = flapProgress * 1.92;
  const innerAngle = innerFlapProgress * 1.84;
  const spanOuter = D / 2;
  const spanInner = 28;

  const backLeftInnerFlap: Pt[] = [
    iso(0, 0, H),
    iso(0, D, H),
    iso(spanInner * Math.cos(innerAngle), D, H + spanInner * Math.sin(innerAngle)),
    iso(spanInner * Math.cos(innerAngle), 0, H + spanInner * Math.sin(innerAngle)),
  ];

  const frontRightInnerFlap: Pt[] = [
    iso(W, 0, H),
    iso(W, D, H),
    iso(W - spanInner * Math.cos(innerAngle), D, H + spanInner * Math.sin(innerAngle)),
    iso(W - spanInner * Math.cos(innerAngle), 0, H + spanInner * Math.sin(innerAngle)),
  ];

  const backOuterFlap: Pt[] = [
    iso(0, D, H),
    iso(W, D, H),
    iso(W, D - spanOuter * Math.cos(outerAngle), H + spanOuter * Math.sin(outerAngle)),
    iso(0, D - spanOuter * Math.cos(outerAngle), H + spanOuter * Math.sin(outerAngle)),
  ];

  const frontOuterFlap: Pt[] = [
    iso(0, 0, H),
    iso(W, 0, H),
    iso(W, spanOuter * Math.cos(outerAngle), H + spanOuter * Math.sin(outerAngle)),
    iso(0, spanOuter * Math.cos(outerAngle), H + spanOuter * Math.sin(outerAngle)),
  ];

  const sealedTapeOpacity = clamp01(1 - flapProgress * 5);
  const sealStrip: Pt[] = [
    iso(12, D / 2 - 6, H + 0.6),
    iso(W - 12, D / 2 - 6, H + 0.6),
    iso(W - 12, D / 2 + 6, H + 0.6),
    iso(12, D / 2 + 6, H + 0.6),
  ];

  // Brand face matrices track boxScale seamlessly from 1.56x sealed -> 1.0x unpacked
  const [brandOx, brandOy] = iso(0, 0, H);
  const brandMat = `matrix(${(COS30 * boxScale).toFixed(4)} ${(SIN30 * boxScale).toFixed(4)} 0 ${boxScale.toFixed(4)} ${brandOx.toFixed(1)} ${brandOy.toFixed(1)})`;

  const [sideOx, sideOy] = iso(W, 0, H);
  const sideMat = `matrix(${(COS30 * boxScale).toFixed(4)} ${(-SIN30 * boxScale).toFixed(4)} 0 ${boxScale.toFixed(4)} ${sideOx.toFixed(1)} ${sideOy.toFixed(1)})`;

  // Box exterior millimeter dimensions move coherently with the datum
  const dimH1 = iso(-14, 0, 0);
  const dimH2 = iso(-14, 0, H);
  const dimHMid = iso(-22, 0, H / 2);

  const dimW1 = iso(0, -12, 0);
  const dimW2 = iso(W, -12, 0);
  const dimWMid = iso(W / 2, -20, 0);

  const dimD1 = iso(W + 12, 0, 0);
  const dimD2 = iso(W + 12, D, 0);
  const dimDMid = iso(W + 20, D / 2, 0);

  // Layer trajectory: open box mouth -> four disjoint vertical & horizontal clear bands
  const mouthCenter = iso(W * 0.5, D * 0.5, H - 10);

  const guideOrigin: Pt = [
    lerp(mouthCenter[0], 342, guideLift),
    lerp(mouthCenter[1], 318, guideLift),
  ];
  const sensorOrigin: Pt = [
    lerp(mouthCenter[0], 360, sensorLift),
    lerp(mouthCenter[1], 138, sensorLift),
  ];
  const pcbOrigin: Pt = [lerp(mouthCenter[0], 378, pcbLift), lerp(mouthCenter[1], 52, pcbLift)];

  const guideMat: Mat = [
    COS30,
    -SIN30,
    COS30,
    SIN30,
    lerp(mouthCenter[0] - 42, 286, guideLift),
    lerp(mouthCenter[1], 326, guideLift),
  ];
  const codeMat: Mat = [
    COS30,
    -0.26,
    0,
    0.92,
    lerp(mouthCenter[0] - 36, 302, codeLift),
    lerp(mouthCenter[1] - 12, 218, codeLift),
  ];
  const sensorMat: Mat = [
    COS30,
    -0.26,
    0,
    0.92,
    lerp(mouthCenter[0] - 32, 318, sensorLift),
    lerp(mouthCenter[1] - 16, 130, sensorLift),
  ];
  const pcbMat: Mat = [
    COS30,
    -SIN30,
    COS30,
    SIN30,
    lerp(mouthCenter[0] - 42, 326, pcbLift),
    lerp(mouthCenter[1] - 8, 56, pcbLift),
  ];

  // Compute exact world coordinates of anchor points directly from component geometry
  const [sealDotX, sealDotY] = iso(W / 2, D / 2, H);
  const calloutSpecs: Array<{
    id: HeroKitLayer;
    label: string;
    subLabel?: string;
    dot: Pt;
    labelY: number;
    lift: number;
    rayProgress: number;
  }> = [
    {
      id: "pcb",
      label: "PCB / Controller",
      dot: applyMat(pcbMat, 80, 18),
      labelY: 56,
      lift: pcbLift,
      rayProgress: pcbRay,
    },
    {
      id: "sensors",
      label: "Sensors / I/O",
      dot: applyMat(sensorMat, 88, 19),
      labelY: 144,
      lift: sensorLift,
      rayProgress: sensorRay,
    },
    {
      id: "code",
      label: "Source Code",
      subLabel: "(Documented)",
      dot: applyMat(codeMat, 94, 20),
      labelY: 232,
      lift: codeLift,
      rayProgress: codeRay,
    },
    {
      id: "guides",
      label: "Circuit & Setup",
      subLabel: "Guides",
      dot: applyMat(guideMat, 84, 24),
      labelY: 324,
      lift: guideLift,
      rayProgress: guideRay,
    },
  ];

  const guideFade = clamp01(guideLift / 0.22);
  const codeFade = clamp01(codeLift / 0.22);
  const sensorFade = clamp01(sensorLift / 0.22);
  const pcbFade = clamp01(pcbLift / 0.22);

  const lineEndX = 516;

  return (
    <div className="about-hero-art-enter relative mx-auto aspect-[19/11] w-full max-w-[min(100%,calc(min(400px,46svh)*19/11))] select-none">
      <svg
        viewBox="0 0 760 440"
        className="h-full w-full overflow-hidden"
        role="img"
        aria-label="Interactive LevUp Projects kit box that opens on hover to reveal Circuit Guides, Source Code, Sensors, and Controller PCB with technical callout notations"
      >
        <defs>
          <pattern
            id={`hatch-${uid}`}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-45)"
          >
            <line x1="0" y1="0" x2="0" y2="6" stroke={ALLOY} strokeOpacity="0.14" strokeWidth="1" />
          </pattern>
        </defs>

        {/* Ground Contact Shadow with Studio Hatch */}
        <polygon points={polyStr(floorShadow)} fill={`url(#hatch-${uid})`} />

        {/* 1. Box Back Interior Walls & Cavity Floor */}
        <polygon points={polyStr(innerFloor)} fill="#833216" stroke={ALLOY} strokeWidth="0.9" />
        <polygon points={polyStr(backWallU0)} fill="#9E3F1E" stroke={ALLOY} strokeWidth="1.15" />
        <polygon points={polyStr(backWallVD)} fill="#B84B25" stroke={ALLOY} strokeWidth="1.15" />

        {/* Back Hinged Flaps (always behind box opening trajectory) */}
        <polygon
          points={polyStr(backLeftInnerFlap)}
          fill={innerAngle > 1.57 ? "#D46036" : "#E56B3F"}
          stroke={ALLOY}
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <polygon
          points={polyStr(backOuterFlap)}
          fill={outerAngle > 1.57 ? "#CE5A31" : "#EE835B"}
          stroke={ALLOY}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        {outerAngle < 1.48 && (
          <polygon
            points={polyStr(frontRightInnerFlap)}
            fill="#DF6B42"
            stroke={ALLOY}
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
        )}

        {/* Dashed Exploded Trajectory Spine from Box Cavity (Fades in once opened) */}
        {guideRay > 0.02 && (
          <g
            stroke={MUTED}
            strokeWidth="1.1"
            strokeDasharray="4 4"
            opacity={(0.65 * Math.min(1, guideRay * 1.4)).toFixed(2)}
            fill="none"
          >
            <line x1={mouthCenter[0]} y1={mouthCenter[1]} x2={pcbOrigin[0]} y2={pcbOrigin[1]} />
            <line
              x1={iso(W * 0.25, D * 0.85, H)[0]}
              y1={iso(W * 0.25, D * 0.85, H)[1]}
              x2={guideOrigin[0] - 46}
              y2={guideOrigin[1]}
            />
            <line
              x1={iso(W * 0.85, D * 0.3, H)[0]}
              y1={iso(W * 0.85, D * 0.3, H)[1]}
              x2={sensorOrigin[0] + 44}
              y2={sensorOrigin[1]}
            />
          </g>
        )}

        {/* 2. Tier 1 — Circuit & Setup Guides (Rises 1st out of Box Cavity) */}
        {guideFade > 0.01 && (
          <g
            opacity={guideFade}
            className="cursor-pointer"
            onMouseEnter={() => onSelectLayer("guides")}
            onMouseLeave={() => onSelectLayer(null)}
            onClick={() => onSelectLayer(activeLayer === "guides" ? null : "guides")}
          >
            <g transform={`matrix(${guideMat.map((n) => n.toFixed(4)).join(" ")})`}>
              {/* Paper stack thickness offset */}
              <polygon points="2,3 86,3 86,55 2,55" fill="#E3E6DE" stroke={ALLOY} strokeWidth="1" />
              {/* Main isometric technical blueprint card */}
              <rect
                x="0"
                y="0"
                width="84"
                height="52"
                rx="2"
                fill={activeLayer === "guides" ? VOLT_SOFT : "#FCFCF8"}
                stroke={activeLayer === "guides" ? VOLT_DEEP : ALLOY}
                strokeWidth={activeLayer === "guides" ? "1.6" : "1.2"}
              />
              {/* Blueprint grid rule + title strip */}
              <rect x="5" y="5" width="74" height="9" fill={ALLOY} fillOpacity="0.08" />
              <line x1="5" y1="17" x2="79" y2="17" stroke={ALLOY} strokeWidth="0.85" />
              <rect x="5" y="5" width="13" height="9" fill={VOLT} />
              {/* Mini circuit schematic trace + IC + resistor */}
              <rect
                x="11"
                y="23"
                width="20"
                height="19"
                rx="1.5"
                fill="white"
                stroke={ALLOY}
                strokeWidth="1.05"
              />
              <path
                d="M31 28h11l2.5-3.5 3 7 3-7 3 7 2.5-3.5h13"
                fill="none"
                stroke={activeLayer === "guides" ? VOLT_DEEP : ALLOY}
                strokeWidth="1.15"
                strokeLinejoin="round"
              />
              <path
                d="M31 38h21v8M47 46h10M49 48.5h6"
                fill="none"
                stroke={MUTED}
                strokeWidth="1.05"
              />
              <circle cx="72" cy="28" r="2.8" fill="none" stroke={VOLT_DEEP} strokeWidth="1.1" />
            </g>
          </g>
        )}

        {/* 3. Tier 2 — Source Code (Documented) (Rises 2nd) */}
        {codeFade > 0.01 && (
          <g
            opacity={codeFade}
            className="cursor-pointer"
            onMouseEnter={() => onSelectLayer("code")}
            onMouseLeave={() => onSelectLayer(null)}
            onClick={() => onSelectLayer(activeLayer === "code" ? null : "code")}
          >
            <g transform={`matrix(${codeMat.map((n) => n.toFixed(4)).join(" ")})`}>
              {/* Beveled depth border */}
              <rect
                x="3"
                y="3"
                width="94"
                height="48"
                rx="3"
                fill="#D7DDD8"
                stroke={ALLOY}
                strokeWidth="1"
              />
              {/* Main IDE window plate */}
              <rect
                x="0"
                y="0"
                width="94"
                height="48"
                rx="3"
                fill={activeLayer === "code" ? VOLT_SOFT : "#FFFFFF"}
                stroke={activeLayer === "code" ? VOLT_DEEP : ALLOY}
                strokeWidth={activeLayer === "code" ? "1.6" : "1.25"}
              />
              {/* Header Bar */}
              <path d="M0 11h94" stroke={ALLOY} strokeWidth="0.9" strokeOpacity="0.35" />
              <circle cx="6.5" cy="5.5" r="1.5" fill={VOLT} />
              <circle cx="11.5" cy="5.5" r="1.5" fill={ALLOY} fillOpacity="0.35" />
              <circle cx="16.5" cy="5.5" r="1.5" fill={ALLOY} fillOpacity="0.2" />
              <text
                x="88"
                y="7.8"
                textAnchor="end"
                fill={MUTED}
                fontFamily="var(--font-mono)"
                fontSize="7"
              >
                main.cpp
              </text>
              {/* </> emblem */}
              <path
                d="M16 22l-5 5 5 5M28 22l5 5-5 5M24 20l-4 14"
                fill="none"
                stroke={activeLayer === "code" ? VOLT_DEEP : ALLOY}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Documented syntax bars */}
              <g strokeLinecap="round" strokeWidth="2">
                <line x1="41" y1="20" x2="83" y2="20" stroke={VOLT} />
                <line x1="41" y1="27" x2="75" y2="27" stroke={ALLOY} strokeOpacity="0.82" />
                <line x1="47" y1="34" x2="84" y2="34" stroke={ALLOY} strokeOpacity="0.52" />
                <line x1="47" y1="41" x2="71" y2="41" stroke={MUTED} strokeOpacity="0.65" />
              </g>
            </g>
          </g>
        )}

        {/* 4. Tier 3 — Sensors / I/O (Ultrasonic HC-SR04 Module, Rises 3rd) */}
        {sensorFade > 0.01 && (
          <g
            opacity={sensorFade}
            className="cursor-pointer"
            onMouseEnter={() => onSelectLayer("sensors")}
            onMouseLeave={() => onSelectLayer(null)}
            onClick={() => onSelectLayer(activeLayer === "sensors" ? null : "sensors")}
          >
            <g transform={`matrix(${sensorMat.map((n) => n.toFixed(4)).join(" ")})`}>
              {/* 4 Compact Gold Dupont Pins (kept within zero-overlap vertical band) */}
              {[33, 41, 49, 57].map((px) => (
                <g key={px}>
                  <line
                    x1={px}
                    y1={38}
                    x2={px}
                    y2={45}
                    stroke={VOLT_DEEP}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <rect x={px - 2} y={36.5} width="4" height="3.5" fill={ALLOY} />
                </g>
              ))}
              {/* PCB Depth Wall */}
              <rect
                x="4"
                y="3"
                width="94"
                height="38"
                rx="2.5"
                fill="#CFD6D1"
                stroke={ALLOY}
                strokeWidth="1.05"
              />
              {/* Main HC-SR04 Carrier PCB */}
              <rect
                x="0"
                y="0"
                width="94"
                height="38"
                rx="2.5"
                fill={activeLayer === "sensors" ? VOLT_SOFT : "#F4F6F0"}
                stroke={activeLayer === "sensors" ? VOLT_DEEP : ALLOY}
                strokeWidth={activeLayer === "sensors" ? "1.6" : "1.25"}
              />
              {/* Quartz Oscillator Crystal Oval */}
              <rect
                x="40"
                y="4"
                width="14"
                height="5.5"
                rx="2.75"
                fill="#E3E7E2"
                stroke={ALLOY}
                strokeWidth="0.9"
              />
              {/* Twin Raised Ultrasonic Transducer Cylinders */}
              {[22, 72].map((cxDrum) => (
                <g key={cxDrum}>
                  <circle
                    cx={cxDrum + 3}
                    cy={20}
                    r="13.5"
                    fill="#D2D8D3"
                    stroke={ALLOY}
                    strokeWidth="1.1"
                  />
                  <circle
                    cx={cxDrum}
                    cy={19}
                    r="13.5"
                    fill="#F9FAF6"
                    stroke={activeLayer === "sensors" ? VOLT_DEEP : ALLOY}
                    strokeWidth="1.25"
                  />
                  <circle
                    cx={cxDrum}
                    cy={19}
                    r="9.2"
                    fill="#ECEFE9"
                    stroke={ALLOY}
                    strokeWidth="0.85"
                  />
                  {MESH_RING_OFFSETS.map((off) => (
                    <line
                      key={off}
                      x1={cxDrum - 6.5}
                      y1={13.5 + off * 0.85}
                      x2={cxDrum + 6.5}
                      y2={13.5 + off * 0.85}
                      stroke={ALLOY}
                      strokeOpacity="0.28"
                      strokeWidth="0.75"
                    />
                  ))}
                  <circle
                    cx={cxDrum}
                    cy={19}
                    r="3.2"
                    fill="none"
                    stroke={MUTED}
                    strokeWidth="0.8"
                  />
                </g>
              ))}
            </g>
          </g>
        )}

        {/* 5. Tier 4 — PCB / Controller (ESP32 Board, Crown Tier 4) */}
        {pcbFade > 0.01 && (
          <g
            opacity={pcbFade}
            className="cursor-pointer"
            onMouseEnter={() => onSelectLayer("pcb")}
            onMouseLeave={() => onSelectLayer(null)}
            onClick={() => onSelectLayer(activeLayer === "pcb" ? null : "pcb")}
          >
            <g transform={`matrix(${pcbMat.map((n) => n.toFixed(4)).join(" ")})`}>
              {/* 3D Extruded PCB Substrate Border */}
              <rect x="2.5" y="3" width="80" height="46" rx="2.5" fill={ALLOY} fillOpacity="0.82" />
              {/* Top PCB Surface */}
              <rect
                x="0"
                y="0"
                width="80"
                height="46"
                rx="2.5"
                fill={activeLayer === "pcb" ? VOLT_SOFT : "#EBF0EC"}
                stroke={activeLayer === "pcb" ? VOLT_DEEP : ALLOY}
                strokeWidth={activeLayer === "pcb" ? "1.6" : "1.25"}
              />
              {/* 4 Corner Mounting Vias */}
              {[
                [4.5, 4.5],
                [75.5, 4.5],
                [4.5, 41.5],
                [75.5, 41.5],
              ].map(([vx, vy], idx) => (
                <circle
                  key={idx}
                  cx={vx}
                  cy={vy}
                  r="1.8"
                  fill="white"
                  stroke={VOLT_DEEP}
                  strokeWidth="0.9"
                />
              ))}
              {/* Twin GPIO Header Strips */}
              {[4, 37].map((railY, rIdx) => (
                <g key={rIdx}>
                  <rect x="11" y={railY} width="58" height="4.8" rx="0.8" fill={ALLOY} />
                  {PIN_ROW.slice(0, 10).map((pinIdx) => (
                    <circle
                      key={pinIdx}
                      cx={15 + pinIdx * 5.6}
                      cy={railY + 2.4}
                      r="1.1"
                      fill={VOLT_SOFT}
                    />
                  ))}
                </g>
              ))}
              {/* Metallic RF Shield Can */}
              <rect
                x="14"
                y="12"
                width="34"
                height="22"
                rx="1.5"
                fill="#FFFFFF"
                stroke={ALLOY}
                strokeWidth="1.15"
              />
              <rect x="16.5" y="14.5" width="29" height="17" rx="0.8" fill="#F1F2EC" />
              {/* Etched Meander PCB Antenna */}
              <path d="M5 16h7v3H5v3h7v3H5v3h7" fill="none" stroke={VOLT_DEEP} strokeWidth="1.05" />
              {/* USB-C Shell on Front-Right Edge */}
              <rect
                x="71"
                y="17.5"
                width="12"
                height="11"
                rx="1.5"
                fill="#DCE1DC"
                stroke={ALLOY}
                strokeWidth="1.1"
              />
              <rect
                x="55"
                y="13"
                width="10"
                height="7"
                rx="0.8"
                fill="white"
                stroke={ALLOY}
                strokeWidth="0.9"
              />
              <circle cx="60" cy="30" r="2.2" fill={VOLT} />
            </g>
          </g>
        )}

        {/* 6. Foreground Kit Box Walls (Draws in front of lower box cavity -> authentic 3D occlusion!) */}
        <g className="cursor-pointer" onClick={onTogglePin}>
          <polygon
            points={polyStr(frontWallV0)}
            fill="#E56B3F"
            stroke={ALLOY}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <polygon
            points={polyStr(sideWallUW)}
            fill="#CC5830"
            stroke={ALLOY}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />

          {/* Isometric Front Brand Silkscreen ("LevUp Projects" + Hex Cube Mark) */}
          <g transform={brandMat} pointerEvents="none">
            <polygon
              points="18,28 26,23 34,28 26,33"
              fill="#FBECE5"
              stroke={ALLOY}
              strokeWidth="0.95"
            />
            <polygon
              points="18,28 26,33 26,43 18,38"
              fill="#F4C7B3"
              stroke={ALLOY}
              strokeWidth="0.95"
            />
            <polygon
              points="34,28 26,33 26,43 34,38"
              fill="#B95B21"
              stroke={ALLOY}
              strokeWidth="0.95"
            />
            <text
              x="40"
              y="35"
              fill={ALLOY}
              fontFamily="var(--font-display)"
              fontSize="11.5"
              fontWeight="700"
              letterSpacing="-0.02em"
            >
              LevUp
            </text>
            <text
              x="40"
              y="47"
              fill={ALLOY}
              fontFamily="var(--font-sans)"
              fontSize="9.5"
              fontWeight="600"
            >
              Projects
            </text>
          </g>

          {/* Isometric Side Spec Markings ("↑↑") */}
          <g transform={sideMat} pointerEvents="none">
            <rect
              x="56"
              y="55"
              width="19"
              height="19"
              rx="1.5"
              fill="none"
              stroke={ALLOY}
              strokeOpacity="0.65"
              strokeWidth="1"
            />
            <path
              d="M62 69V60m-2 2l2-2 2 2M69 69V60m-2 2l2-2 2 2"
              fill="none"
              stroke={ALLOY}
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Front Short Flap & Front Outer Flap */}
          {outerAngle >= 1.48 && (
            <polygon
              points={polyStr(frontRightInnerFlap)}
              fill="#D15D35"
              stroke={ALLOY}
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
          )}
          <polygon
            points={polyStr(frontOuterFlap)}
            fill={outerAngle > 1.57 ? "#D46138" : "#F08E68"}
            stroke={ALLOY}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />

          {/* Top Seam Kraft Seal Tape (visible only while closed/packed) */}
          {sealedTapeOpacity > 0.02 && (
            <g opacity={sealedTapeOpacity}>
              <polygon
                points={polyStr(sealStrip)}
                fill="#FBECE5"
                stroke={ALLOY}
                strokeWidth="1.1"
              />
            </g>
          )}
        </g>

        {/* 7. Live Millimeter Dimension Frame Tracking Box Anchor */}
        <g stroke={MUTED} strokeWidth="1" strokeOpacity="0.72" fill="none">
          {/* 240 mm Height */}
          <line x1={dimH1[0]} y1={dimH1[1]} x2={dimH2[0]} y2={dimH2[1]} />
          <path
            d={`M${dimH1[0] - 4} ${dimH1[1]}h8M${dimH2[0] - 4} ${dimH2[1]}h8`}
            strokeLinecap="round"
          />
          {/* 320 mm Width */}
          <line x1={dimW1[0]} y1={dimW1[1]} x2={dimW2[0]} y2={dimW2[1]} />
          {/* 260 mm Depth */}
          <line x1={dimD1[0]} y1={dimD1[1]} x2={dimD2[0]} y2={dimD2[1]} />
        </g>
        <g fill={MUTED} fontFamily="var(--font-mono)" fontSize="11.5" fontWeight="500">
          <text
            x={dimHMid[0]}
            y={dimHMid[1]}
            textAnchor="middle"
            transform={`rotate(-90 ${dimHMid[0].toFixed(1)} ${dimHMid[1].toFixed(1)})`}
          >
            240 mm
          </text>
          <text
            x={dimWMid[0]}
            y={dimWMid[1] + 5}
            textAnchor="middle"
            transform={`rotate(30 ${dimWMid[0].toFixed(1)} ${(dimWMid[1] + 5).toFixed(1)})`}
          >
            320 mm
          </text>
          <text
            x={dimDMid[0] + 6}
            y={dimDMid[1] + 6}
            textAnchor="middle"
            transform={`rotate(-30 ${(dimDMid[0] + 6).toFixed(1)} ${(dimDMid[1] + 6).toFixed(1)})`}
          >
            260 mm
          </text>
        </g>

        {/* 8. Sealed State Prompt Overlay (calm static copper marker on 1.62x sealed box) */}
        {t < 0.22 && (
          <g opacity={clamp01(1 - t * 4.5)} className="cursor-pointer" onClick={onTogglePin}>
            <circle cx={sealDotX} cy={sealDotY} r="4.5" fill={VOLT} />
            <circle
              cx={sealDotX}
              cy={sealDotY}
              r="9"
              fill="none"
              stroke={VOLT}
              strokeOpacity="0.32"
              strokeWidth="1.2"
            />
            <line
              x1={sealDotX}
              y1={sealDotY}
              x2={sealDotX + 46}
              y2={sealDotY - 46}
              stroke={ALLOY}
              strokeOpacity="0.48"
              strokeWidth="1.15"
            />
            <line
              x1={sealDotX + 46}
              y1={sealDotY - 46}
              x2="528"
              y2={sealDotY - 46}
              stroke={ALLOY}
              strokeOpacity="0.48"
              strokeWidth="1.15"
            />
            <text
              x="540"
              y={sealDotY - 50}
              fill={MUTED}
              fontFamily="var(--font-mono)"
              fontSize="12"
              fontWeight="500"
            >
              Project kit · Sealed
            </text>
            <text
              x="540"
              y={sealDotY - 31}
              fill={VOLT_DEEP}
              fontFamily="var(--font-sans)"
              fontSize="14"
              fontWeight="600"
            >
              Hover box to unpack →
            </text>
          </g>
        )}

        {/* 9. Staggered Precision Notation Leaders (Draw sequentially per unlocked part!) */}
        {calloutSpecs.map(({ id, label, subLabel, dot, labelY, rayProgress }) => {
          if (rayProgress <= 0.02) return null;
          const isActive = activeLayer === id;
          const [cx, cy] = dot;
          const lineY = labelY - 4;
          const elbowX = Math.min(cx + Math.max(14, Math.abs(lineY - cy)), lineEndX - 20);
          const labelAlpha = clamp01((rayProgress - 0.35) / 0.65);

          return (
            <g
              key={id}
              tabIndex={0}
              role="button"
              aria-pressed={isActive}
              aria-label={`Inspect ${label}${subLabel ? ` ${subLabel}` : ""}`}
              className="cursor-pointer focus:outline-none"
              onMouseEnter={() => onSelectLayer(id)}
              onMouseLeave={() => onSelectLayer(null)}
              onFocus={() => onSelectLayer(id)}
              onBlur={() => onSelectLayer(null)}
              onClick={() => onSelectLayer(isActive ? null : id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectLayer(isActive ? null : id);
                }
              }}
            >
              <rect
                x={cx - 16}
                y={Math.min(cy, lineY) - 16}
                width={750 - (cx - 16)}
                height={Math.abs(lineY - cy) + 42}
                fill="transparent"
              />

              {/* Self-Drawing CAD Leader Line */}
              <path
                d={`M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${elbowX.toFixed(1)} ${lineY} H ${lineEndX}`}
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={(1 - rayProgress).toFixed(3)}
                fill="none"
                stroke={isActive ? VOLT_DEEP : ALLOY}
                strokeWidth={isActive ? "1.8" : "1.15"}
                strokeOpacity={isActive ? "1" : "0.62"}
                strokeLinejoin="round"
              />

              {isActive && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="6.5"
                  fill="none"
                  stroke={VOLT}
                  strokeOpacity="0.4"
                  strokeWidth="1.4"
                />
              )}

              <circle
                cx={cx}
                cy={cy}
                r={isActive ? "4.2" : "3"}
                fill={isActive ? VOLT : ALLOY}
                opacity={Math.min(1, rayProgress * 2.5)}
              />

              <g opacity={labelAlpha}>
                <text
                  x={lineEndX + 12}
                  y={labelY}
                  fill={isActive ? VOLT_DEEP : ALLOY}
                  fontFamily="var(--font-sans)"
                  fontSize="14.5"
                  fontWeight={isActive ? "700" : "600"}
                >
                  {label}
                </text>
                {subLabel && (
                  <text
                    x={lineEndX + 12}
                    y={labelY + 17}
                    fill={isActive ? VOLT_DEEP : MUTED}
                    fontFamily="var(--font-sans)"
                    fontSize="13"
                    fontWeight="400"
                  >
                    {subLabel}
                  </text>
                )}
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ─── Band 2: What LevUp Actually Provides Icons (40px precision linework) ─── */

export function ProvideMarketplaceIcon() {
  return (
    <svg viewBox="0 0 40 40" fill="none" className="size-9 shrink-0" aria-hidden="true">
      <rect x="10" y="10" width="20" height="20" rx="2" stroke={ALLOY} strokeWidth="1.5" />
      <rect x="14.5" y="14.5" width="11" height="11" rx="1" stroke={VOLT_DEEP} strokeWidth="1.4" />
      <path
        d="M15 5v5M20 5v5M25 5v5M15 30v5M20 30v5M25 30v5M5 15h5M5 20h5M5 25h5M30 15h5M30 20h5M30 25h5"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ProvideCustomIcon() {
  return (
    <svg viewBox="0 0 40 40" fill="none" className="size-9 shrink-0" aria-hidden="true">
      <rect x="6" y="8" width="28" height="24" rx="3" stroke={ALLOY} strokeWidth="1.5" />
      <path
        d="M15 16l-4 4 4 4M25 16l4 4-4 4M21.5 14.5l-3 11"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="11" cy="12" r="1" fill={VOLT} />
    </svg>
  );
}

export function ProvideSupportIcon() {
  return (
    <svg viewBox="0 0 40 40" fill="none" className="size-9 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="5.5" stroke={VOLT_DEEP} strokeWidth="1.5" />
      <path
        d="M20 7.5l2.1 2.9 3.5-.5.8 3.5 3.3 1.4-.9 3.4 2.1 2.8-2.1 2.8.9 3.4-3.3 1.4-.8 3.5-3.5-.5L20 32.5l-2.1-2.9-3.5.5-.8-3.5-3.3-1.4.9-3.4L9.1 20l2.1-2.8-.9-3.4 3.3-1.4.8-3.5 3.5.5L20 7.5z"
        stroke={ALLOY}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ─── Band 3: Dark Alloy Purpose Exploded Wireframe CAD Overlay ─── */

const purposeCallouts: Array<{
  id: PurposeLayer;
  label: string;
  dot: [number, number];
  lineEndX: number;
  y: number;
}> = [
  { id: "lid", label: "Top Cover", dot: [344, 112], lineEndX: 528, y: 116 },
  { id: "pcb", label: "Controller PCB", dot: [348, 198], lineEndX: 528, y: 202 },
  { id: "posts", label: "Mounting Posts", dot: [318, 254], lineEndX: 528, y: 258 },
  { id: "base", label: "Enclosure (Base)", dot: [342, 344], lineEndX: 528, y: 348 },
];

export function PurposeEnclosureArtwork({
  activeLayer,
  onSelectLayer,
}: {
  activeLayer: PurposeLayer | null;
  onSelectLayer: (layer: PurposeLayer | null) => void;
}) {
  return (
    <div className="relative aspect-[16/9] w-full select-none">
      <img
        src={to("/workbench/about-purpose-enclosure.jpg")}
        alt="Exploded dark-mode CAD enclosure blueprint showing acrylic top cover, controller PCB, mounting posts, and cutaway base housing"
        width={1280}
        height={720}
        loading="lazy"
        decoding="async"
        className="about-dark-art-blend block h-full w-full object-cover"
      />
      <svg viewBox="0 0 800 450" className="absolute inset-0 h-full w-full">
        {/* Controller PCB status LED marker */}
        <circle
          cx="312"
          cy="196"
          r="5.5"
          fill="none"
          stroke={VOLT}
          strokeOpacity="0.38"
          strokeWidth="1.2"
        />
        <circle cx="312" cy="196" r="2.6" fill={VOLT} />

        {purposeCallouts.map(({ id, label, dot: [cx, cy], lineEndX, y }) => {
          const isActive = activeLayer === id;
          return (
            <g
              key={id}
              className="cursor-pointer"
              onMouseEnter={() => onSelectLayer(id)}
              onMouseLeave={() => onSelectLayer(null)}
              onClick={() => onSelectLayer(isActive ? null : id)}
            >
              <rect
                x={cx - 16}
                y={cy - 18}
                width={780 - (cx - 16)}
                height={36}
                fill="transparent"
              />
              <line
                x1={cx}
                y1={cy}
                x2={lineEndX}
                y2={cy}
                stroke={isActive ? VOLT : "white"}
                strokeOpacity={isActive ? "1" : "0.5"}
                strokeWidth={isActive ? "1.6" : "1.1"}
              />
              <circle cx={cx} cy={cy} r={isActive ? "4" : "2.8"} fill={isActive ? VOLT : "white"} />
              <text
                x={lineEndX + 12}
                y={y}
                fill={isActive ? "#FFFFFF" : "#D4E2DE"}
                fontFamily="var(--font-sans)"
                fontSize="15"
                fontWeight={isActive ? "600" : "400"}
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ─── Band 4: 4 Custom Animated Workflow Step Artworks ─── */

export function WorkflowDiscoverArtwork({ active }: { active: boolean }) {
  const accent = active ? VOLT_DEEP : ALLOY;
  return (
    <svg viewBox="0 0 64 56" fill="none" className="size-14 shrink-0" aria-hidden="true">
      <rect
        x="10"
        y="8"
        width="38"
        height="44"
        rx="3"
        fill="white"
        stroke={ALLOY}
        strokeWidth="1.5"
      />
      <rect
        x="21"
        y="4"
        width="16"
        height="7"
        rx="2"
        fill={MINERAL}
        stroke={ALLOY}
        strokeWidth="1.5"
      />
      <path
        d="M17 20l2.5 2.5 4.5-4.5"
        stroke={accent}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="about-step-tick-1"
      />
      <path
        d="M17 29l2.5 2.5 4.5-4.5"
        stroke={accent}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="about-step-tick-2"
      />
      <path
        d="M17 38l2.5 2.5 4.5-4.5"
        stroke={accent}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="about-step-tick-3"
      />
      <path
        d="M28 20h13M28 29h13M28 38h10"
        stroke={ALLOY}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

export function WorkflowDefineArtwork({ active }: { active: boolean }) {
  const accent = active ? VOLT_DEEP : ALLOY;
  return (
    <svg viewBox="0 0 64 56" fill="none" className="size-14 shrink-0" aria-hidden="true">
      <rect
        x="8"
        y="10"
        width="46"
        height="34"
        rx="3"
        fill="white"
        stroke={ALLOY}
        strokeWidth="1.5"
      />
      <path d="M18 44l-2 6h30l-2-6" stroke={ALLOY} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M16 21h30M16 32h30" stroke={ALLOY} strokeWidth="1.5" strokeLinecap="round" />
      <circle
        cx="25"
        cy="21"
        r="3.2"
        fill={active ? VOLT_SOFT : "white"}
        stroke={accent}
        strokeWidth="1.6"
        className="about-slider-knob-1"
      />
      <circle
        cx="38"
        cy="32"
        r="3.2"
        fill={active ? VOLT_SOFT : "white"}
        stroke={accent}
        strokeWidth="1.6"
        className="about-slider-knob-2"
      />
    </svg>
  );
}

export function WorkflowDeliverArtwork({ active }: { active: boolean }) {
  const accent = active ? VOLT_DEEP : ALLOY;
  return (
    <svg viewBox="0 0 64 56" fill="none" className="size-14 shrink-0" aria-hidden="true">
      <g className="about-box-sheet">
        <polygon
          points="22,12 40,6 48,16 30,22"
          fill={active ? VOLT_SOFT : MINERAL}
          stroke={accent}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </g>
      <polygon
        points="14,22 32,14 50,22 32,30"
        fill={MINERAL}
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polygon
        points="14,22 32,30 32,48 14,40"
        fill="white"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polygon
        points="32,30 50,22 50,40 32,48"
        fill="#E5E7DF"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M23 18l18 8" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function WorkflowSetupArtwork({ active }: { active: boolean }) {
  const accent = active ? VOLT_DEEP : ALLOY;
  return (
    <svg viewBox="0 0 64 56" fill="none" className="size-14 shrink-0" aria-hidden="true">
      <rect
        x="12"
        y="10"
        width="40"
        height="28"
        rx="2.5"
        fill="white"
        stroke={ALLOY}
        strokeWidth="1.5"
      />
      <path
        d="M7 42h50l-3 5H10l-3-5z"
        fill={MINERAL}
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <g className="about-wrench-cal">
        <path
          d="M27 28l9-9a4.5 4.5 0 0 1 5.6-5.6l-3 3 2.5 2.5 3-3A4.5 4.5 0 0 1 38.5 21l-9 9a2.2 2.2 0 0 1-3-3z"
          fill={active ? VOLT_SOFT : MINERAL}
          stroke={accent}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/* ─── Band 5: Studio Pen-and-Ink Discipline Artworks ─── */

export function HardwareDisciplineArtwork() {
  return (
    <div className="aspect-[16/9] w-full overflow-hidden">
      <img
        src={to("/workbench/about-discipline-hardware.jpg")}
        alt="Technical pen-and-ink illustration of an isometric microcontroller PCB with GPIO headers and capacitors"
        width={1280}
        height={720}
        decoding="async"
        className="about-light-art-blend block h-full w-full object-contain"
      />
    </div>
  );
}

export function SoftwareDisciplineArtwork() {
  return (
    <div className="aspect-[16/9] w-full overflow-hidden">
      <img
        src={to("/workbench/about-discipline-software.jpg")}
        alt="Technical pen-and-ink illustration of overlapping isometric code window and telemetry chart panel"
        width={1280}
        height={720}
        decoding="async"
        className="about-light-art-blend block h-full w-full object-contain"
      />
    </div>
  );
}

export function HybridDisciplineArtwork() {
  return (
    <div className="aspect-[16/9] w-full overflow-hidden">
      <img
        src={to("/workbench/about-discipline-hybrid.jpg")}
        alt="Technical pen-and-ink illustration of a controller PCB wired to an ultrasonic sensor and NEMA stepper motor"
        width={1280}
        height={720}
        decoding="async"
        className="about-light-art-blend block h-full w-full object-contain"
      />
    </div>
  );
}
