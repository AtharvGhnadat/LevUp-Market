import "./home.css";
import { BenefitStrip } from "@/sections/home/BenefitStrip";
import { CategoryGrid } from "@/sections/home/CategoryGrid";
import { FeaturedProjects } from "@/sections/home/FeaturedProjects";
import { HeroSection } from "@/sections/home/HeroSection";
import { HowItWorks } from "@/sections/home/HowItWorks";

export function HomePage() {
  return (
    <>
      {__LEVUP_PUBLIC_HOME_URL__ && (
        <>
          <link rel="canonical" href={__LEVUP_PUBLIC_HOME_URL__} />
          <meta property="og:url" content={__LEVUP_PUBLIC_HOME_URL__} />
          <script type="application/ld+json">
            {JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "LevUp Projects",
              url: __LEVUP_PUBLIC_HOME_URL__,
            })}
          </script>
        </>
      )}
      <HeroSection />
      <BenefitStrip />
      <HowItWorks />
      <CategoryGrid />
      <FeaturedProjects />
    </>
  );
}
