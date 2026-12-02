import {
  BookOpen,
  FileCode2,
  HelpCircle,
  Headphones,
  Wrench,
  ShieldCheck,
  Cpu,
  Terminal,
  PackageCheck,
} from "lucide-react";

export interface SearchItem {
  id: string;
  title: string;
  description: string;
  category: "guides" | "documentation" | "faq" | "support";
  categoryLabel: string;
  href: string;
  tags: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: "purchases" | "downloads" | "shipping" | "revisions" | "account";
  actionLabel?: string;
  actionHref?: string;
}

export const faqCategories = [
  { id: "all", label: "All Topics" },
  { id: "purchases", label: "Purchases & Payments" },
  { id: "downloads", label: "Digital Downloads" },
  { id: "shipping", label: "Shipping & Delivery" },
  { id: "revisions", label: "Revisions & Warranty" },
  { id: "account", label: "Account & Support" },
] as const;

export const faqItems: FaqItem[] = [
  {
    id: "payment-methods",
    category: "purchases",
    question: "What payment methods are supported on LevUp?",
    answer:
      "We support all major Indian payment methods powered by Cashfree Payments, including UPI (Google Pay, PhonePe, Paytm, BHIM), Debit & Credit cards (Visa, MasterCard, RuPay), and Netbanking across 50+ banks. All transactions are 256-bit encrypted and processed with zero hidden surcharge.",
    actionLabel: "View project catalog",
    actionHref: "/projects",
  },
  {
    id: "pricing-taxes",
    category: "purchases",
    question: "Are taxes and GST included in the displayed package prices?",
    answer:
      "Yes, all catalog package prices are fully inclusive of applicable GST. An official tax invoice detailing HSN/SAC codes and GST registration is automatically generated upon order completion and stored in your account order history.",
    actionLabel: "Check your orders",
    actionHref: "/dashboard/orders",
  },
  {
    id: "student-eligibility",
    category: "purchases",
    question: "Do I need to be an engineering student to purchase or order?",
    answer:
      "No. LevUp projects are available to engineering students, hobbyists, independent researchers, and commercial hardware teams. If you are a student, you can optionally add your university and branch in your Academic Profile to receive relevant technical recommendations.",
    actionLabel: "Update academic profile",
    actionHref: "/account/academic",
  },
  {
    id: "digital-download-access",
    category: "downloads",
    question: "How do I access digital deliverables after payment?",
    answer:
      "Digital files (firmware source code, circuit schematics, PCB Gerbers, Bill of Materials, and documentation PDFs) are instantly provisioned to your account upon verified payment. You can access and download them anytime under Dashboard → My Projects or directly on the order receipt page.",
    actionLabel: "Access purchased projects",
    actionHref: "/dashboard/projects",
  },
  {
    id: "file-retention-license",
    category: "downloads",
    question: "How long are my purchased project files preserved?",
    answer:
      "Your purchased project packages remain permanently accessible in your account with unlimited re-downloads. You receive a perpetual, non-exclusive license to use, modify, flash, and adapt the provided code and schematics for your academic submissions or personal hardware builds.",
  },
  {
    id: "format-deliverables",
    category: "downloads",
    question: "What file formats are provided in project packages?",
    answer:
      "Packages include standard, unencrypted files: C/C++ firmware (.ino, PlatformIO .cpp/.h, or Python .py), circuit schematics (PDF and editable CAD files), production-ready Gerber archives (.zip compatible with JLCPCB, PCBWay), component Bill of Materials (.csv), and 3D enclosure models (.stl and .step).",
    actionLabel: "Read technical docs",
    actionHref: "/resources/documentation",
  },
  {
    id: "shipping-timelines",
    category: "shipping",
    question: "What are the shipping timelines for physical hardware kits?",
    answer:
      "Standard physical hardware kits are assembled, bench-tested, and dispatched within 2 to 4 business days. Delivery across major metro cities in India (Bengaluru, Mumbai, Delhi-NCR, Pune, Hyderabad, Chennai) takes 2 to 3 days, while rest-of-India delivery takes 4 to 6 business days with express courier tracking (Blue Dart, Delhivery, DTDC).",
    actionLabel: "Manage delivery addresses",
    actionHref: "/account/addresses",
  },
  {
    id: "hardware-packaging",
    category: "shipping",
    question: "How is delicate hardware and sensor equipment packaged?",
    answer:
      "Every hardware assembly is enclosed in anti-static ESD shielding bags, cushioned with multi-layer high-density foam, and housed in rigid protective boxes. High-precision sensors and development boards undergo full electrical isolation and shockproofing prior to dispatch.",
  },
  {
    id: "shipping-address-changes",
    category: "shipping",
    question: "Can I change my delivery address after placing an order?",
    answer:
      "If your physical order has not yet been dispatched, you can update the shipping address immediately by submitting a ticket in Dashboard → Support with your order ID. Once a tracking AWB number is generated, address re-routing must be handled directly with the courier partner.",
    actionLabel: "Contact support",
    actionHref: "/dashboard/support",
  },
  {
    id: "revisions-policy",
    category: "revisions",
    question: "What is the policy for technical revisions and code modifications?",
    answer:
      "Every purchased package includes a 14-day technical support and revision window. If you encounter compilation issues, library incompatibilities with newer OS environments, or need clarification on circuit connections, our engineering team provides direct troubleshooting assistance.",
    actionLabel: "View project guidelines",
    actionHref: "/resources/project-guidelines#delivery-revisions",
  },
  {
    id: "hardware-replacement-warranty",
    category: "revisions",
    question: "What happens if a hardware component arrives defective or damaged?",
    answer:
      "All physical hardware packages carry a 7-day DOA (Dead On Arrival) replacement guarantee. If any microcontroller, sensor, or PCB exhibits hardware faults upon arrival, test results verified with our engineering desk will trigger an immediate replacement dispatch at zero additional cost.",
    actionLabel: "File a replacement claim",
    actionHref: "/dashboard/support",
  },
  {
    id: "refund-cancellation-policy",
    category: "revisions",
    question: "Can I cancel an order or request a refund?",
    answer:
      "For digital-only packages, refunds are evaluated if the deliverables demonstrably fail to match the published technical specifications and our team cannot resolve the defect within 48 hours. For physical kits, cancellations are accepted prior to dispatch. Please review our full Refund & Cancellation policy for detailed terms.",
    actionLabel: "Read refund policy",
    actionHref: "/refund-policy",
  },
  {
    id: "custom-brief-tracking",
    category: "account",
    question: "Where do I track custom project quotations and milestones?",
    answer:
      "Custom hardware and software requests submitted through our Custom Development brief builder are reviewed by senior engineers within 24 hours. You can review the scoped quotation, agreed milestones, and progress updates in Dashboard → Custom Requests.",
    actionLabel: "Open custom requests",
    actionHref: "/dashboard/custom-requests",
  },
  {
    id: "cart-preservation",
    category: "account",
    question: "Where is my cart saved if I switch devices or browsers?",
    answer:
      "Your cart selections, chosen tiers, and custom add-ons are kept in local storage on your current browser. When you sign in to your LevUp account, your selections are synchronized so you can complete checkout smoothly.",
    actionLabel: "Review cart",
    actionHref: "/cart",
  },
  {
    id: "support-response-time",
    category: "account",
    question: "How fast does the engineering support team reply?",
    answer:
      "Our engineering desk operates Monday through Saturday, 9:00 AM to 7:00 PM IST. Priority tickets related to ongoing orders receive replies within 4 hours, and standard inquiries receive comprehensive technical responses within 24 hours.",
    actionLabel: "Open a support ticket",
    actionHref: "/dashboard/support",
  },
];

export const projectDomains = [
  {
    id: "iot-systems",
    name: "IoT & Wireless Systems",
    tagline: "Connected edge nodes, cloud telemetry, and remote control",
    description:
      "End-to-end architectures leveraging MQTT, HTTP REST, WebSockets, and LoRaWAN for telemetry, home automation, asset tracking, and industrial monitoring.",
    controllers: ["ESP32-S3", "Raspberry Pi Pico W", "STM32 + SIM800L"],
    protocols: ["MQTT", "HTTPS", "BLE 5.0", "LoRa / Zigbee"],
    categorySlug: "iot",
  },
  {
    id: "embedded-firmware",
    name: "Embedded Systems & Firmware",
    tagline: "Low-latency bare-metal control, RTOS, and hardware drivers",
    description:
      "Deterministic embedded engineering using FreeRTOS, memory-constrained peripherals, interrupt-driven timers, and hardware-accelerated DSP processing.",
    controllers: ["STM32F4 / G4", "ESP32 Dual-Core", "RP2040", "Arduino Mega"],
    protocols: ["SPI (high-speed)", "I2C (Fast Mode+)", "UART / RS-485", "CAN Bus"],
    categorySlug: "embedded",
  },
  {
    id: "robotics-mechatronics",
    name: "Robotics & Automation",
    tagline: "Motor control, inverse kinematics, and autonomous navigation",
    description:
      "Mechatronic systems combining PID motor speed loops, BLDC field-oriented control, LiDAR SLAM, ultrasonic obstacle mapping, and multi-axis robotic arms.",
    controllers: ["Raspberry Pi 4 / 5", "ESP32-CAM", "Arduino Uno / Nano"],
    protocols: ["PWM / Timer Capture", "I2C IMU MPU6050", "ROS / ROS2", "UART LiDAR"],
    categorySlug: "robotics",
  },
  {
    id: "edge-ai-vision",
    name: "Edge AI & Machine Learning",
    tagline: "On-device inferencing, computer vision, and neural classification",
    description:
      "Deploying quantized neural networks directly on microcontrollers or edge SBCs for real-time anomaly detection, facial recognition, defect classification, and speech triggers.",
    controllers: ["Raspberry Pi 5", "ESP32-S3 (ESP-NN)", "NVIDIA Jetson Nano", "OpenMV"],
    protocols: ["TensorFlow Lite Micro", "Edge Impulse", "OpenCV", "YOLOv8-Nano"],
    categorySlug: "ai-ml",
  },
  {
    id: "power-analog-pcb",
    name: "Electronics & Custom PCB",
    tagline: "Power management, analog conditioning, and PCB layout",
    description:
      "Switch-mode power supplies (SMPS), Li-ion battery charging circuits (TP4056 / MP2617), analog sensor front-ends, EMI mitigation, and multi-layer PCB design.",
    controllers: ["Custom ATmega328P", "STM32F103 Custom", "Op-Amp Buffers"],
    protocols: ["KiCad 8", "Altium Designer", "EasyEDA Pro", "Gerber RS-274X"],
    categorySlug: "electronics",
  },
  {
    id: "software-hybrid",
    name: "Software & Hybrid Systems",
    tagline: "Web management dashboards, cloud APIs, and cross-platform clients",
    description:
      "Full-stack integration linking embedded hardware to modern responsive web apps, cloud databases (Supabase, PostgreSQL), and real-time visualization dashboards.",
    controllers: ["Node.js / Express", "Next.js / React", "FastAPI / Python", "PostgreSQL"],
    protocols: ["RESTful APIs", "WebSocket streams", "Server-Sent Events", "JWT Auth"],
    categorySlug: "software",
  },
];

export const packageComparison = [
  {
    deliverable: "Complete Clean Source Code",
    description:
      "Documented, modular C/C++ or Python source with dependency configs and build instructions",
    codeTier: true,
    kitTier: true,
    turnkeyTier: true,
  },
  {
    deliverable: "High-Resolution Circuit Schematics",
    description:
      "Color-coded wiring diagrams, pinout guides, and CAD circuit files in vector PDF format",
    codeTier: true,
    kitTier: true,
    turnkeyTier: true,
  },
  {
    deliverable: "Production PCB Gerber Files",
    description:
      "Standard RS-274X drill & layer files ready for instant JLCPCB / PCBWay manufacturing",
    codeTier: true,
    kitTier: true,
    turnkeyTier: true,
  },
  {
    deliverable: "Complete Bill of Materials (BOM)",
    description:
      "Detailed spreadsheet with component specs, tolerances, package sizes, and distributor links",
    codeTier: true,
    kitTier: true,
    turnkeyTier: true,
  },
  {
    deliverable: "Bench Test & Calibration Guide",
    description:
      "Step-by-step verification checklist, sensor calibration values, and serial test scripts",
    codeTier: true,
    kitTier: true,
    turnkeyTier: true,
  },
  {
    deliverable: "Pre-Tested Hardware Kit",
    description: "All microcontrollers, sensors, modules, custom PCB, and connecting jumper cables",
    codeTier: false,
    kitTier: true,
    turnkeyTier: true,
  },
  {
    deliverable: "Factory Flash & Burn-In Testing",
    description:
      "Hardware arrives pre-programmed with verified firmware and tested under load for 4+ hours",
    codeTier: false,
    kitTier: true,
    turnkeyTier: true,
  },
  {
    deliverable: "Custom 3D Printed / Acrylic Enclosure",
    description:
      "Precision-milled or 3D printed chassis with cutouts for USB, display, and power ports",
    codeTier: false,
    kitTier: false,
    turnkeyTier: true,
  },
  {
    deliverable: "1-on-1 Engineering Walkthrough Call",
    description:
      "30-minute private video session with a senior engineer covering architecture and troubleshooting",
    codeTier: false,
    kitTier: false,
    turnkeyTier: true,
  },
  {
    deliverable: "Technical Support Window",
    description: "Dedicated ticket channel for firmware, wiring, and project queries",
    codeTier: "14 Days",
    kitTier: "30 Days",
    turnkeyTier: "60 Days",
  },
];

export const documentationSections = [
  {
    id: "repository-structure",
    title: "Repository & Deliverable Structure",
    lead: "Standard directory layout provided in every project release archive.",
    content: `All LevUp project archives follow a standardized, predictable folder layout designed for immediate deployment in industry-standard development environments (VS Code with PlatformIO, Arduino IDE, or terminal command line).`,
    tree: [
      { path: "firmware/", desc: "Controller source code and target platform files" },
      {
        path: "firmware/src/main.cpp",
        desc: "Main system loop, state machine, and peripheral dispatch",
      },
      {
        path: "firmware/include/config.h",
        desc: "Pin assignments, network credentials, and thresholds",
      },
      {
        path: "firmware/platformio.ini",
        desc: "Target MCU environments, baud rates, and dependency declarations",
      },
      {
        path: "hardware/schematics/",
        desc: "Vector PDF schematics and editable CAD files (KiCad / EasyEDA)",
      },
      { path: "hardware/gerbers/", desc: "RS-274X zipped fabrication files for PCB manufacturing" },
      {
        path: "hardware/bom.csv",
        desc: "Structured Bill of Materials with manufacturer part numbers",
      },
      { path: "enclosure/", desc: "3D printable STL files and STEP mechanical models" },
      {
        path: "docs/wiring-guide.pdf",
        desc: "Breadboard / PCB wiring diagram with pin-by-pin lookup",
      },
      {
        path: "docs/test-protocol.md",
        desc: "Step-by-step verification checklist and expected serial telemetry",
      },
    ],
  },
  {
    id: "toolchain-setup",
    title: "Toolchain Setup & Firmware Flashing",
    lead: "Quick-start guide for flashing your microcontrollers reliably.",
    steps: [
      {
        step: "01",
        name: "Install USB Drivers",
        desc: "Ensure your development computer recognizes USB-UART bridge ICs (Silicon Labs CP2102, WCH CH340, or FTDI). On Windows, check Device Manager under Ports (COM & LPT).",
      },
      {
        step: "02",
        name: "Open Project in PlatformIO or Arduino IDE",
        desc: "PlatformIO in VS Code automatically resolves all external library dependencies specified in platformio.ini. If using Arduino IDE 2.x, copy the libraries listed in docs/libraries.txt to your sketchbook folder.",
      },
      {
        step: "03",
        name: "Configure Pinouts & Network Credentials",
        desc: "Open firmware/include/config.h (or config.ino) and adjust WiFi SSID/password, MQTT broker address, or sensor calibration offsets before compiling.",
      },
      {
        step: "04",
        name: "Flash Target Microcontroller",
        desc: "Select the correct serial COM port. For ESP32 boards, hold the BOOT button when flashing begins if auto-reset is not configured.",
      },
    ],
    codeSnippet: `; platformio.ini sample environment
[env:esp32dev]
platform = espressif32 @ 6.5.0
board = esp32dev
framework = arduino
monitor_speed = 115200
upload_speed = 921600
lib_deps =
    bblanchon/ArduinoJson @ ^7.0.0
    knolleary/PubSubClient @ ^2.8
    adafruit/Adafruit Unified Sensor @ ^1.1.14`,
  },
  {
    id: "schematic-conventions",
    title: "Circuit Schematics & Pin Mapping Conventions",
    lead: "Engineering standards used across all LevUp circuit designs.",
    points: [
      {
        title: "Strict 3.3V vs 5.0V Logic Protection",
        desc: "Modern microcontrollers (ESP32, RP2040, STM32) operate at 3.3V logic. When connecting 5V legacy sensors (e.g., HC-SR04 ultrasonic or 5V I2C sensors), bi-directional MOSFET level shifters or resistive voltage dividers are explicitly integrated.",
      },
      {
        title: "Power Rail Decoupling & Brownout Prevention",
        desc: "Every sensor breakout and active IC includes a 100nF ceramic decoupling capacitor placed immediately adjacent to the VCC/GND pins, plus a 10µF to 100µF electrolytic buffer on high-current rails (Wi-Fi bursts, servos).",
      },
      {
        title: "I2C Bus Pullup Resistors",
        desc: "Standard 4.7kΩ pullup resistors are placed on the SDA and SCL lines connected to the 3.3V rail to ensure crisp digital rise times at 100kHz and 400kHz bus clocks.",
      },
      {
        title: "Inductive Load Flyback Protection",
        desc: "DC motors, solenoids, and electromagnetic relays always feature 1N4007 or Schottky flyback diodes across coils to prevent back-EMF voltage spikes from damaging switching MOSFETs.",
      },
    ],
  },
  {
    id: "troubleshooting-matrix",
    title: "Diagnostic & Troubleshooting Matrix",
    lead: "Quick resolutions for common embedded hardware and software anomalies.",
    items: [
      {
        symptom: "COM Port not detected in Device Manager / IDE",
        cause: "Charge-only USB cable or missing USB-to-UART bridge driver (CH340/CP2102)",
        action:
          "Use a verified 4-wire data USB cable; install official WCH CH34x or Silicon Labs CP210x VCP drivers from vendor website.",
      },
      {
        symptom: "ESP32 'Brownout detector was triggered' loop",
        cause: "Insufficient current capacity during initial Wi-Fi RF power spike (>450mA)",
        action:
          "Do not power ESP32 exclusively from computer USB hub; supply at least 5V 1.5A via external adapter or add a 470µF capacitor across 5V and GND.",
      },
      {
        symptom: "I2C Sensor 'Device not acknowledged (NACK)' error",
        cause: "Incorrect 7-bit I2C address, missing pullups, or loose SDA/SCL wire connections",
        action:
          "Flash the I2C scanner utility from docs/i2c-scanner.ino to identify the live address; verify SDA connects to SDA and SCL to SCL.",
      },
      {
        symptom: "Compilation error: 'fatal error: WiFi.h: No such file or directory'",
        cause:
          "Wrong board selected in IDE target board manager (e.g. Arduino Uno selected instead of ESP32)",
        action:
          "In Tools → Board, select the correct family (e.g. ESP32 Arduino → ESP32 Dev Module); ensure the Espressif board index is installed.",
      },
    ],
  },
];

export const searchIndex: SearchItem[] = [
  // Guides
  {
    id: "guide-domain-selection",
    title: "Choosing an Engineering Domain",
    description:
      "Compare IoT, Embedded Systems, Robotics, AI/ML, and Power Electronics to find the right project scope.",
    category: "guides",
    categoryLabel: "Project Guide",
    href: "/resources/project-guidelines#domains",
    tags: ["domain", "iot", "embedded", "robotics", "ai", "ml", "selection", "kicad", "esp32"],
  },
  {
    id: "guide-packages",
    title: "Comparing Project Packages & Deliverables",
    description: "Detailed breakdown of Source Code, Assembled Kit, and Turnkey Prototype tiers.",
    category: "guides",
    categoryLabel: "Project Guide",
    href: "/resources/project-guidelines#packages",
    tags: ["packages", "tier", "source code", "hardware kit", "turnkey", "pricing", "gerber"],
  },
  {
    id: "guide-custom-brief",
    title: "How to Specify a Custom Project Brief",
    description:
      "Writing clear functional specifications, pin requirements, sensor constraints, and milestones.",
    category: "guides",
    categoryLabel: "Project Guide",
    href: "/resources/project-guidelines#custom-brief",
    tags: ["custom", "brief", "quotation", "specifications", "engineering", "requirements"],
  },
  {
    id: "guide-delivery-revisions",
    title: "Delivery Timeline & 14-Day Revision Policy",
    description:
      "Understanding milestone verification, quality assurance testing, and technical support windows.",
    category: "guides",
    categoryLabel: "Project Guide",
    href: "/resources/project-guidelines#delivery-revisions",
    tags: ["delivery", "revisions", "timeline", "support", "warranty", "testing", "shipping"],
  },

  // Documentation
  {
    id: "doc-repo-structure",
    title: "Repository Directory Structure",
    description: "Standard file hierarchy: /firmware, /hardware, /schematics, /bom, and /docs.",
    category: "documentation",
    categoryLabel: "Documentation",
    href: "/resources/documentation#repository-structure",
    tags: ["repository", "folders", "structure", "source code", "schematic", "gerbers", "bom"],
  },
  {
    id: "doc-toolchain-setup",
    title: "Firmware Toolchain & Flashing Guide",
    description:
      "Step-by-step flashing instructions for Arduino IDE, VS Code PlatformIO, and ESP-IDF.",
    category: "documentation",
    categoryLabel: "Documentation",
    href: "/resources/documentation#toolchain-setup",
    tags: ["firmware", "flash", "platformio", "arduino", "esp32", "upload", "com port", "driver"],
  },
  {
    id: "doc-schematic-conventions",
    title: "Circuit Schematics & Pin Mapping Conventions",
    description:
      "Level shifting, decoupling capacitors, pullup resistors, and power safety guidelines.",
    category: "documentation",
    categoryLabel: "Documentation",
    href: "/resources/documentation#schematic-conventions",
    tags: ["schematic", "circuit", "pinout", "voltage", "level shifter", "3.3v", "5v", "pullup"],
  },
  {
    id: "doc-troubleshooting",
    title: "Diagnostic & Troubleshooting Matrix",
    description:
      "Resolving COM port issues, brownout resets, I2C address nacks, and compiler errors.",
    category: "documentation",
    categoryLabel: "Documentation",
    href: "/resources/documentation#troubleshooting-matrix",
    tags: ["troubleshooting", "error", "brownout", "i2c", "com port", "nack", "debug", "crash"],
  },

  // FAQs
  ...faqItems.map((item) => ({
    id: `faq-${item.id}`,
    title: item.question,
    description: item.answer.slice(0, 140) + "…",
    category: "faq" as const,
    categoryLabel: "Help Center FAQ",
    href: `/faq#${item.id}`,
    tags: [
      item.category,
      "faq",
      "help",
      ...item.question
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3),
    ],
  })),

  // Support
  {
    id: "support-ticket-management",
    title: "Open a Structured Support Ticket",
    description:
      "Submit a tracked support request for order assistance, hardware replacement, or code debugging.",
    category: "support",
    categoryLabel: "Support",
    href: "/dashboard/support",
    tags: ["support", "ticket", "help", "contact", "replacement", "order", "issue", "message"],
  },
  {
    id: "support-messages",
    title: "Read Engineering Support Messages",
    description: "Review real-time responses and replies from the engineering desk.",
    category: "support",
    categoryLabel: "Support",
    href: "/dashboard/messages",
    tags: ["messages", "inbox", "reply", "support desk", "responses"],
  },
  {
    id: "support-orders",
    title: "Order Status & Shipment Tracking",
    description:
      "View tracking numbers, dispatch dates, and carrier details for physical hardware.",
    category: "support",
    categoryLabel: "Support",
    href: "/dashboard/orders",
    tags: ["orders", "shipping", "tracking", "courier", "delivery", "receipt", "invoice"],
  },
];
