import type { SVGProps } from "react";

const ALLOY = "#203735";
const VOLT = "#DE5D28";

export function IotSystemsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
      aria-hidden="true"
      {...props}
    >
      {/* Cloud outline */}
      <path
        d="M12 21a5 5 0 0 1 9.5-2 4 4 0 0 1 7.5 1.5 4 4 0 0 1-1 7.5H12a4 4 0 0 1 0-8"
        stroke={ALLOY}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Wi-Fi broadcast wave in Volt */}
      <path d="M16 19a4 4 0 0 1 6 0" stroke={VOLT} strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="19" cy="21.5" r="1" fill={VOLT} />

      {/* Network bus lines descending to nodes */}
      <line x1="19" y1="28" x2="19" y2="33" stroke={ALLOY} strokeWidth="1.5" />
      <line x1="10" y1="33" x2="28" y2="33" stroke={ALLOY} strokeWidth="1.5" />
      <line x1="10" y1="33" x2="10" y2="36" stroke={ALLOY} strokeWidth="1.5" />
      <line x1="19" y1="33" x2="19" y2="36" stroke={ALLOY} strokeWidth="1.5" />
      <line x1="28" y1="33" x2="28" y2="36" stroke={ALLOY} strokeWidth="1.5" />

      {/* 3 device node squares */}
      <rect
        x="8"
        y="36"
        width="4"
        height="4"
        rx="0.5"
        stroke={ALLOY}
        strokeWidth="1.25"
        fill="white"
      />
      <rect
        x="17"
        y="36"
        width="4"
        height="4"
        rx="0.5"
        stroke={ALLOY}
        strokeWidth="1.25"
        fill="white"
      />
      <rect
        x="26"
        y="36"
        width="4"
        height="4"
        rx="0.5"
        stroke={ALLOY}
        strokeWidth="1.25"
        fill="white"
      />
    </svg>
  );
}

export function SoftwareProjectsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
      aria-hidden="true"
      {...props}
    >
      {/* Laptop Screen */}
      <rect
        x="8"
        y="10"
        width="24"
        height="17"
        rx="2"
        stroke={ALLOY}
        strokeWidth="1.75"
        fill="white"
      />
      {/* Code </ > in Volt */}
      <path
        d="M14 16.5l-2.5 2 2.5 2"
        stroke={VOLT}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="18.5"
        y1="15"
        x2="21.5"
        y2="22"
        stroke={VOLT}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M26 16.5l2.5 2-2.5 2"
        stroke={VOLT}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Laptop base deck */}
      <path
        d="M5 27h30l-2 3H7l-2-3z"
        stroke={ALLOY}
        strokeWidth="1.75"
        strokeLinejoin="round"
        fill="#F2F3ED"
      />
    </svg>
  );
}

export function EmbeddedSystemsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
      aria-hidden="true"
      {...props}
    >
      {/* Outer Chip Body */}
      <rect
        x="10"
        y="10"
        width="20"
        height="20"
        rx="2"
        stroke={ALLOY}
        strokeWidth="1.75"
        fill="white"
      />

      {/* Volt Microchip Core */}
      <rect
        x="14"
        y="14"
        width="12"
        height="12"
        rx="1"
        stroke={VOLT}
        strokeWidth="1.25"
        fill="#FDF2EC"
      />
      <circle cx="17.5" cy="17.5" r="0.75" fill={VOLT} />
      <circle cx="22.5" cy="17.5" r="0.75" fill={VOLT} />
      <circle cx="17.5" cy="22.5" r="0.75" fill={VOLT} />
      <circle cx="22.5" cy="22.5" r="0.75" fill={VOLT} />

      {/* Connecting Pins */}
      {/* Top pins */}
      <line x1="14" y1="5" x2="14" y2="10" stroke={ALLOY} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="20" y1="5" x2="20" y2="10" stroke={ALLOY} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="26" y1="5" x2="26" y2="10" stroke={ALLOY} strokeWidth="1.5" strokeLinecap="round" />
      {/* Bottom pins */}
      <line
        x1="14"
        y1="30"
        x2="14"
        y2="35"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="20"
        y1="30"
        x2="20"
        y2="35"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="26"
        y1="30"
        x2="26"
        y2="35"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Left pins */}
      <line x1="5" y1="14" x2="10" y2="14" stroke={ALLOY} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="5" y1="20" x2="10" y2="20" stroke={ALLOY} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="5" y1="26" x2="10" y2="26" stroke={ALLOY} strokeWidth="1.5" strokeLinecap="round" />
      {/* Right pins */}
      <line
        x1="30"
        y1="14"
        x2="35"
        y2="14"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="30"
        y1="20"
        x2="35"
        y2="20"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="30"
        y1="26"
        x2="35"
        y2="26"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function RoboticsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
      aria-hidden="true"
      {...props}
    >
      {/* Robotic Arm Base */}
      <rect
        x="7"
        y="31"
        width="16"
        height="4"
        rx="1"
        stroke={ALLOY}
        strokeWidth="1.75"
        fill="white"
      />
      <path d="M11 31l2-7h4l2 7H11z" stroke={ALLOY} strokeWidth="1.5" fill="#F4F4EE" />

      {/* Shoulder Joint in Volt */}
      <circle cx="15" cy="22" r="3" stroke={VOLT} strokeWidth="1.75" fill="white" />
      <circle cx="15" cy="22" r="1.25" fill={VOLT} />

      {/* Arm Upper Segment */}
      <line
        x1="16.5"
        y1="19.5"
        x2="24.5"
        y2="11.5"
        stroke={ALLOY}
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Elbow Joint */}
      <circle cx="26" cy="10" r="2.5" stroke={ALLOY} strokeWidth="1.5" fill="white" />

      {/* Forearm Segment */}
      <line
        x1="28.5"
        y1="11"
        x2="32.5"
        y2="16"
        stroke={ALLOY}
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Gripper / End-effector */}
      <circle cx="33.5" cy="17.5" r="1.5" fill={ALLOY} />
      <path
        d="M32 20c1 2 2 3 3.5 3m-4.5-2.5c2 1 3.5 1.5 4.5 1.5"
        stroke={ALLOY}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AiMlIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
      aria-hidden="true"
      {...props}
    >
      {/* Left side: Brain hemisphere convolutions */}
      <path
        d="M19 8a5.5 5.5 0 0 0-5 3.5 5 5 0 0 0-4 4.5 5 5 0 0 0 .5 4 4.5 4.5 0 0 0 1 5.5 5 5 0 0 0 7.5 4.5"
        stroke={ALLOY}
        strokeWidth="1.75"
        strokeLinecap="round"
        fill="white"
      />
      {/* Internal brain fold */}
      <path
        d="M13 16c1.5 1 3 0 4 1.5s-1.5 3 0 4.5"
        stroke={ALLOY}
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Center dividing line */}
      <line x1="19" y1="8" x2="19" y2="30" stroke={ALLOY} strokeWidth="1.5" strokeLinecap="round" />

      {/* Right side: Neural network branches in Volt */}
      {/* Branch 1 */}
      <path
        d="M19 12h5l4-3"
        stroke={VOLT}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="30" cy="8" r="2" stroke={VOLT} strokeWidth="1.25" fill="#FDF2EC" />

      {/* Branch 2 */}
      <line x1="19" y1="19" x2="31" y2="19" stroke={VOLT} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="33" cy="19" r="2" stroke={VOLT} strokeWidth="1.25" fill="#FDF2EC" />

      {/* Branch 3 */}
      <path
        d="M19 26h5l4 3"
        stroke={VOLT}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="30" cy="30" r="2" stroke={VOLT} strokeWidth="1.25" fill="#FDF2EC" />
    </svg>
  );
}

export function ElectronicsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
      aria-hidden="true"
      {...props}
    >
      {/* Oscilloscope Chassis */}
      <rect
        x="6"
        y="12"
        width="28"
        height="18"
        rx="2"
        stroke={ALLOY}
        strokeWidth="1.75"
        fill="white"
      />
      {/* Feet */}
      <line x1="9" y1="30" x2="9" y2="33" stroke={ALLOY} strokeWidth="1.75" strokeLinecap="round" />
      <line
        x1="31"
        y1="30"
        x2="31"
        y2="33"
        stroke={ALLOY}
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Display Screen */}
      <rect
        x="8.5"
        y="14.5"
        width="16"
        height="13"
        rx="1.5"
        stroke={ALLOY}
        strokeWidth="1"
        fill="#FAFBF9"
      />

      {/* Waveform signal on screen in Volt */}
      <path
        d="M9.5 21.5h2.5l2-4 2.5 8 2.5-6 1.5 2h2"
        stroke={VOLT}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Controls panel on right */}
      <circle cx="28.5" cy="17.5" r="1.5" fill={ALLOY} />
      <circle cx="28.5" cy="24.5" r="1.5" fill={ALLOY} />
      <line
        x1="25.5"
        y1="12"
        x2="25.5"
        y2="30"
        stroke={ALLOY}
        strokeWidth="0.75"
        strokeOpacity="0.25"
      />
    </svg>
  );
}

export function HybridSolutionsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
      aria-hidden="true"
      {...props}
    >
      {/* Top Layer in Alloy */}
      <path
        d="M20 7l12 6-12 6-12-6 12-6z"
        stroke={ALLOY}
        strokeWidth="1.75"
        strokeLinejoin="round"
        fill="white"
      />

      {/* Middle Layer in Volt */}
      <path
        d="M8 17.5l12 6 12-6"
        stroke={VOLT}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Bottom Layer in Alloy */}
      <path
        d="M8 22.5l12 6 12-6"
        stroke={ALLOY}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Third bottom layer */}
      <path
        d="M8 27.5l12 6 12-6"
        stroke={ALLOY}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
