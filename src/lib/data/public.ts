import { cache } from "react";
import { aboutProfile, aboutStory, beyondWeb, experience, skillGroups, technologies } from "@/lib/about";
import { demos as demoCatalog } from "@/lib/demos";
import { packages as packageCatalog } from "@/lib/packages";
import { projects as projectCatalog } from "@/lib/projects";
import { services as serviceCatalog } from "@/lib/services";
import { siteConfig } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  mapDemo,
  mapPackage,
  mapProfile,
  mapProject,
  mapService,
  mapSocial,
  type DemoRow,
  type PackageRow,
  type ProfileRow,
  type ProjectRow,
  type ServiceRow,
} from "@/lib/data/mappers";
import type { AboutContent, CmsSettings, SocialLinks } from "@/types/cms";
import type { StudioService, WebsiteDemo, WebsitePackage, WebsiteProject } from "@/types/content";

export type PublicCatalog = {
  projects: WebsiteProject[];
  demos: WebsiteDemo[];
  packages: WebsitePackage[];
  services: StudioService[];
  about: AboutContent;
  social: SocialLinks;
  settings: CmsSettings;
  source: "supabase" | "catalog";
};

function catalogFallback(): PublicCatalog {
  return {
    projects: projectCatalog.filter((item) => item.published),
    demos: demoCatalog,
    packages: packageCatalog,
    services: serviceCatalog,
    about: {
      name: aboutProfile.name,
      role: aboutProfile.role,
      headline: aboutProfile.headline,
      basedIn: aboutProfile.basedIn,
      portrait: aboutProfile.portrait,
      portraitAlt: aboutProfile.portraitAlt,
      availability: aboutProfile.availability,
      whatIDo: aboutProfile.whatIDo,
      careAbout: aboutProfile.careAbout,
      biography: aboutProfile.biography,
      lead: aboutStory.lead,
      body: aboutStory.body,
      personal: aboutStory.personal,
      beyondWebTitle: beyondWeb.title,
      beyondWebLead: beyondWeb.lead,
      beyondWebItems: [...beyondWeb.items],
      skillGroups: [...skillGroups],
      technologies: [...technologies],
      experience: [...experience],
    },
    social: { ...siteConfig.profiles },
    settings: { studioEmail: siteConfig.contact.email },
    source: "catalog",
  };
}

export const getPublicCatalog = cache(async (): Promise<PublicCatalog> => {
  if (!isSupabaseConfigured()) return catalogFallback();

  try {
    const supabase = createPublicClient();
    const [
      projectsRes,
      demosRes,
      packagesRes,
      servicesRes,
      profileRes,
      socialRes,
      settingsRes,
    ] = await Promise.all([
      supabase
        .from("projects")
        .select("*, project_images(*)")
        .eq("published", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("demos")
        .select("*, demo_images(*)")
        .eq("published", true)
        .order("sort_order", { ascending: true }),
      supabase.from("packages").select("*").eq("published", true).order("sort_order", { ascending: true }),
      supabase.from("services").select("*").eq("published", true).order("sort_order", { ascending: true }),
      supabase.from("profiles").select("*").limit(1).maybeSingle(),
      supabase.from("social_links").select("platform, url").order("sort_order", { ascending: true }),
      supabase.from("site_settings").select("studio_email").limit(1).maybeSingle(),
    ]);

    const error =
      projectsRes.error ||
      demosRes.error ||
      packagesRes.error ||
      servicesRes.error ||
      profileRes.error ||
      socialRes.error ||
      settingsRes.error;
    if (error) {
      console.error("[helacode] public catalog", error.message);
      return catalogFallback();
    }

    if (!projectsRes.data?.length && !demosRes.data?.length && !packagesRes.data?.length) {
      return catalogFallback();
    }

    return {
      projects: (projectsRes.data as ProjectRow[])
        .map(mapProject)
        .sort((a, b) => a.displayOrder - b.displayOrder),
      demos: (demosRes.data as DemoRow[]).map(mapDemo),
      packages: (packagesRes.data as PackageRow[]).map(mapPackage),
      services: (servicesRes.data as ServiceRow[]).map(mapService),
      about: profileRes.data
        ? mapProfile(profileRes.data as ProfileRow)
        : catalogFallback().about,
      social: mapSocial(socialRes.data ?? []),
      settings: {
        studioEmail: settingsRes.data?.studio_email || siteConfig.contact.email,
      },
      source: "supabase",
    };
  } catch (error) {
    console.error("[helacode] public catalog", error);
    return catalogFallback();
  }
});

export async function getPublicProjects() {
  return (await getPublicCatalog()).projects;
}

export async function getPublicProject(slug: string) {
  return (await getPublicProjects()).find((item) => item.slug === slug);
}

export async function getPublicDemos() {
  return (await getPublicCatalog()).demos;
}

export async function getPublicDemo(slug: string) {
  return (await getPublicDemos()).find((item) => item.slug === slug);
}

export async function getPublicPackages() {
  return (await getPublicCatalog()).packages;
}

export async function getPublicPackage(slug: string) {
  return (await getPublicPackages()).find((item) => item.slug === slug);
}

export async function getPublicServices() {
  return (await getPublicCatalog()).services;
}

export async function getPublicService(slug: string) {
  return (await getPublicServices()).find((item) => item.slug === slug);
}
