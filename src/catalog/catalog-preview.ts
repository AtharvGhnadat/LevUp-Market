import type { PublishedProject } from "./catalog-repository";
import { catalogProjects } from "@/data/catalog-projects";

type PreviewConcept = Pick<
  PublishedProject,
  | "slug"
  | "title"
  | "summary"
  | "category"
  | "categoryLabel"
  | "technologies"
  | "deliveryType"
  | "projectType"
  | "difficulty"
  | "deliverables"
  | "imagePath"
  | "customizable"
  | "startingPrice"
>;

const concepts: PreviewConcept[] = [
  {
    slug: "pid-line-follower",
    title: "PID Line-Following Robot",
    summary:
      "Tune a differential-drive rover to track straight sections and curves using real-time reflectance readings.",
    category: "robotics",
    categoryLabel: "Robotics",
    technologies: ["Arduino", "C++", "PID control"],
    deliveryType: "hybrid",
    projectType: "built-on-order",
    difficulty: "beginner",
    deliverables: ["source-code", "circuit-files", "hardware-kit"],
    imagePath: "/projects/autonomous-line-follower-robot.jpg",
    customizable: true,
    startingPrice: 349900,
  },
  {
    slug: "lorawan-weather-station",
    title: "LoRaWAN Weather Station",
    summary:
      "Build a weather node that records temperature, humidity and pressure and relays readings to a remote dashboard.",
    category: "iot-electronics",
    categoryLabel: "IoT & Electronics",
    technologies: ["ESP32", "LoRaWAN", "BME280"],
    deliveryType: "hybrid",
    projectType: "built-on-order",
    difficulty: "intermediate",
    deliverables: ["source-code", "circuit-files", "hardware-kit"],
    imagePath: "/projects/embedded-weather-station.jpg",
    customizable: true,
    startingPrice: 549900,
  },
  {
    slug: "lab-equipment-booking",
    title: "Lab Equipment Booking Portal",
    summary:
      "Manage lab time slots, staff approvals and equipment availability through a role-based scheduling application.",
    category: "software-development",
    categoryLabel: "Software Development",
    technologies: ["React", "TypeScript", "PostgreSQL"],
    deliveryType: "digital",
    projectType: "ready-made",
    difficulty: "intermediate",
    deliverables: ["source-code", "technical-report"],
    customizable: true,
    startingPrice: 249900,
  },
  {
    slug: "motor-condition-logger",
    title: "Motor Vibration and Temperature Logger",
    summary:
      "Capture vibration and temperature at a motor housing and inspect trends for changes in operating conditions.",
    category: "embedded-systems",
    categoryLabel: "Embedded Systems",
    technologies: ["STM32", "FreeRTOS", "MEMS sensors"],
    deliveryType: "hybrid",
    projectType: "built-on-order",
    difficulty: "advanced",
    deliverables: ["source-code", "technical-report", "circuit-files"],
    imagePath: "/workbench/electronics.webp",
    customizable: false,
    startingPrice: 699900,
  },
  {
    slug: "gesture-controlled-arm",
    title: "Gesture-Controlled Robotic Arm",
    summary:
      "Map motion from a handheld orientation sensor to the servo positions of a compact robotic arm.",
    category: "robotics",
    categoryLabel: "Robotics",
    technologies: ["Arduino", "MPU6050", "C++"],
    deliveryType: "physical",
    projectType: "built-on-order",
    difficulty: "intermediate",
    deliverables: ["hardware-kit", "circuit-files", "technical-report"],
    imagePath: "/projects/gesture-controlled-robotic-arm.jpg",
    customizable: true,
    startingPrice: 649900,
  },
  {
    slug: "dc-converter-design",
    title: "DC Buck Converter Design and Simulation",
    summary:
      "Compare duty cycle, output ripple and transient response in a step-down converter under different loads.",
    category: "simulation-design",
    categoryLabel: "Simulation & Design",
    technologies: ["LTspice", "Power electronics", "PWM"],
    deliveryType: "digital",
    projectType: "ready-made",
    difficulty: "intermediate",
    deliverables: ["simulation-files", "circuit-files", "technical-report"],
    imagePath: "/workbench/electronics.webp",
    customizable: false,
    startingPrice: 199900,
  },
];

export const catalogPreviewProjects: PublishedProject[] = [
  ...catalogProjects,
  ...concepts.map((concept) => ({
    ...concept,
    searchTerms: [],
    createdAt: "2026-11-23",
  })),
].map((project, index) => ({
  ...project,
  id: `LP-PREVIEW-${String(index + 1).padStart(2, "0")}`,
  slug: `preview-${project.slug}`,
  recommendedRank: index,
  preview: true,
  hasPackages: true,
  ...(project.slug === "solar-energy-monitoring-system" && {
    imagePath: "/projects/iot-smart-energy-monitor.jpg",
  }),
}));
