import { AboutPage } from "./AboutPage";
import { ResourceHub } from "./resources/ResourceHub";
import { HelpCenter } from "./resources/HelpCenter";
import { ProjectGuides } from "./resources/ProjectGuides";
import { Documentation } from "./resources/Documentation";
import { ContactSupport } from "./resources/ContactSupport";
import { KnowledgeArticle, KnowledgeLibrary } from "./resources/KnowledgePages";
import {
  kindRoutes,
  resourceLibraryRoutes,
  slugPattern,
  type ResourceKind,
} from "@/resources/model";
import { to } from "@/lib/routes";

export function ResourcePage({ path }: { path: string }) {
  if (path === "/about") {
    return <AboutPage />;
  }

  for (const [kind, prefix] of Object.entries(kindRoutes)) {
    if (path.startsWith(prefix + "/")) {
      const slug = path.slice(prefix.length + 1);
      if (slug.length <= 80 && slugPattern.test(slug)) {
        return <KnowledgeArticle kind={kind as ResourceKind} slug={slug} />;
      }
      break;
    }
  }
  if (path === resourceLibraryRoutes.guide) return <KnowledgeLibrary kind="guide" />;
  if (path === resourceLibraryRoutes.doc) return <KnowledgeLibrary kind="doc" />;
  if (path === resourceLibraryRoutes.help) return <KnowledgeLibrary kind="help" />;
  if (path === "/resources/support" || path === "/contact") return <ContactSupport />;

  if (path === "/resources/project-guidelines" || path === "/resources/project-guides") {
    return <ProjectGuides />;
  }

  if (path === "/resources/documentation" || path === "/docs") {
    return <Documentation />;
  }

  if (path === "/faq") {
    return <HelpCenter />;
  }

  if (path === "/resources") return <ResourceHub />;
  return (
    <section className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="font-display text-3xl font-bold">Resource unavailable</h1>
      <a className="mt-3 inline-block text-volt-text underline" href={to("/resources")}>
        Browse resources
      </a>
    </section>
  );
}
