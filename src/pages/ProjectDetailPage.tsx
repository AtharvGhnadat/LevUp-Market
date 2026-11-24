import { useEffect } from "react";
import { ProjectBreadcrumb } from "@/components/project-detail/ProjectBreadcrumb";
import { ProjectGallery } from "@/components/project-detail/ProjectGallery";
import { ProjectInformationTabs } from "@/components/project-detail/ProjectInformationTabs";
import { ProjectMetadata } from "@/components/project-detail/ProjectMetadata";
import { PurchaseConfigurator } from "@/components/project-detail/PurchaseConfigurator";
import { RelatedProjects } from "@/components/project-detail/RelatedProjects";
import { getProjectDetail } from "@/data/project-details";
import { PublishedProjectDetail } from "./PublishedProjectDetail";

export function ProjectDetailPage({ slug }: { slug: string }) {
  const project = getProjectDetail(slug);
  const fromPublishedCatalog =
    new URLSearchParams(window.location.search).get("catalog") === "published";
  if (fromPublishedCatalog || !project) return <PublishedProjectDetail key={slug} slug={slug} />;
  return <LegacyProjectDetail project={project} />;
}

function LegacyProjectDetail({
  project,
}: {
  project: NonNullable<ReturnType<typeof getProjectDetail>>;
}) {
  useEffect(() => {
    const previousTitle = document.title;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previousDescription = description?.content;
    document.title = `${project.displayTitle} — LevUp Projects`;
    if (description) description.content = project.description;
    return () => {
      document.title = previousTitle;
      if (description && previousDescription) description.content = previousDescription;
    };
  }, [project]);

  return (
    <div className="bg-paper">
      <div className="mx-auto w-full max-w-[1348px] px-5 sm:px-8">
        <ProjectBreadcrumb project={project} />

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-[minmax(0,38fr)_minmax(0,34fr)_minmax(350px,28fr)] xl:gap-7">
          <div className="min-w-0">
            <ProjectGallery media={project.media} />
          </div>
          <div className="min-w-0">
            <ProjectMetadata project={project} />
          </div>
          <div className="min-w-0 md:col-span-2 xl:col-span-1 xl:row-span-2">
            <PurchaseConfigurator project={project} />
          </div>
          <div className="min-w-0 md:col-span-2 xl:col-span-2">
            <ProjectInformationTabs project={project} />
          </div>
        </div>

        <div className="mt-7">
          <RelatedProjects project={project} />
        </div>
      </div>
    </div>
  );
}
