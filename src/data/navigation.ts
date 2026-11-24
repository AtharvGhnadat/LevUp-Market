import { BookOpen, FileCode2, Headphones, HelpCircle, type LucideIcon } from "lucide-react";
import { categories } from "./categories";

export type NavLink = { label: string; href: string };

export type ResourceLink = {
  label: string;
  href: string;
  description: string;
  icon: LucideIcon;
};

/** Routes follow the PRD route inventory (section 10) where one exists. */
export const resourceLinks: ResourceLink[] = [
  {
    href: "/resources/project-guidelines",
    label: "Project Guides",
    description: "Learn, select, and build engineering projects",
    icon: BookOpen,
  },
  {
    href: "/resources/documentation",
    label: "Documentation",
    description: "Technical files, setup and implementation",
    icon: FileCode2,
  },
  {
    href: "/faq",
    label: "Help Center",
    description: "Purchases, downloads, accounts, refunds",
    icon: HelpCircle,
  },
  {
    href: "/dashboard/support",
    label: "Contact Support",
    description: "Get assistance from the engineering team",
    icon: Headphones,
  },
];

export const allProjectsLink: NavLink = { label: "All projects", href: "/projects" };

export const projectCategoryLinks = categories.map(({ slug, name }) => ({
  slug,
  label: name,
  href: `/projects?category=${slug}`,
}));

export const howItWorksHref = "/#how-it-works";

export const primaryNav: NavLink[] = [
  { label: "Custom development", href: "/custom-project" },
  { label: "How it works", href: howItWorksHref },
];

export function currentProjectLink(path: string, search: string): string | undefined {
  if (path !== allProjectsLink.href) return;
  const category = new URLSearchParams(search).get("category");
  return category
    ? projectCategoryLinks.find(({ slug }) => slug === category)?.href
    : allProjectsLink.href;
}

export const footerGroups: Array<{ title: string; links: NavLink[] }> = [
  {
    title: "Explore",
    links: [
      { label: "All Projects", href: "/projects" },
      { label: "Project Categories", href: "/#categories" },
      { label: "Custom Development", href: "/custom-project" },
      { label: "How It Works", href: howItWorksHref },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Contact Support", href: "/dashboard/support" },
      { label: "Help Center", href: "/faq" },
      { label: "Project Guides", href: "/resources/project-guidelines" },
      { label: "Documentation", href: "/resources/documentation" },
    ],
  },
  {
    title: "Company & Policies",
    links: [
      { label: "About LevUp", href: "/about" },
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Refund Policy", href: "/refund-policy" },
    ],
  },
];

export const footerPolicyLinks: NavLink[] = [
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Refund Policy", href: "/refund-policy" },
];
