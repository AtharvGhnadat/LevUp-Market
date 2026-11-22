import { BenefitStrip } from "@/sections/home/BenefitStrip";
import { CategoryGrid } from "@/sections/home/CategoryGrid";
import { FeaturedProjects } from "@/sections/home/FeaturedProjects";
import { HeroSection } from "@/sections/home/HeroSection";
import { HowItWorks } from "@/sections/home/HowItWorks";

export function HomePage() {
  return (
    <>
      <HeroSection />
      <BenefitStrip />
      <HowItWorks />
      <CategoryGrid />
      <FeaturedProjects />
    </>
  );
}
