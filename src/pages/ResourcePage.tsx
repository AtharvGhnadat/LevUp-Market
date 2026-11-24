import { AboutPage } from "./AboutPage";
import { ResourceHub } from "./resources/ResourceHub";
import { HelpCenter } from "./resources/HelpCenter";
import { ProjectGuides } from "./resources/ProjectGuides";
import { Documentation } from "./resources/Documentation";
import { ContactSupport } from "./resources/ContactSupport";

export function ResourcePage({ path }: { path: string }) {
  if (path === "/about") {
    return <AboutPage />;
  }

  if (path === "/resources/project-guidelines" || path === "/resources/project-guides") {
    return <ProjectGuides />;
  }

  if (path === "/resources/documentation" || path === "/docs") {
    return <Documentation />;
  }

  if (path === "/faq") {
    return <HelpCenter />;
  }

  if (path === "/contact") {
    return <ContactSupport />;
  }

  return <ResourceHub />;
}
