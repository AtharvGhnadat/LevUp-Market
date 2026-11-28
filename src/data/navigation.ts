import { categories } from "./categories";

export type NavLink = { label: string; href: string };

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
      { label: "Resources Hub", href: "/resources" },
      { label: "Help Center", href: "/resources/help" },
      { label: "Project Guides", href: "/resources/guides" },
      { label: "Documentation", href: "/resources/docs" },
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
