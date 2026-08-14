import { createSupabaseServerClient } from "@/lib/supabase/server";
import { revalidatePublicSite } from "@/server/cms/revalidate";
import { uniqueSlug } from "@/lib/id";
import {
  demoWrite,
  mapDemo,
  mapEnquiry,
  mapPackage,
  mapProfile,
  mapProject,
  mapService,
  mapSocial,
  packageWrite,
  profileWrite,
  projectWrite,
  serviceWrite,
  type DemoRow,
  type EnquiryRow,
  type PackageRow,
  type ProfileRow,
  type ProjectRow,
  type ServiceRow,
} from "@/lib/data/mappers";
import type { AboutContent, ActivityItem, DashboardPayload, EnquiryStatus, SocialLinks } from "@/types/cms";
import type { StudioService, WebsiteDemo, WebsitePackage, WebsiteProject } from "@/types/content";
import {
  defaultPortfolioStats,
  normalizePortfolioStats,
  validatePortfolioStats,
  type PortfolioStat,
} from "@/lib/stats";
import {
  normalizeWhatsAppButton,
  validateWhatsAppButton,
  type WhatsAppButtonConfig,
} from "@/lib/whatsapp";

async function adminClient() {
  return createSupabaseServerClient();
}

function throwIf(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

function afterPublicWrite<T>(value: T): T {
  revalidatePublicSite();
  return value;
}

const projectSelect = "*, project_images(*)";
const demoSelect = "*, demo_images(*)";

export async function listProjects() {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("projects").select(projectSelect).order("sort_order");
  throwIf(error);
  return (data as ProjectRow[]).map(mapProject);
}

export async function getProjectBySlug(slug: string) {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("projects").select(projectSelect).eq("slug", slug).maybeSingle();
  throwIf(error);
  return data ? mapProject(data as ProjectRow) : null;
}

async function syncProjectImages(projectId: string, screenshots: WebsiteProject["screenshots"]) {
  const supabase = await adminClient();
  const { error: delError } = await supabase.from("project_images").delete().eq("project_id", projectId);
  throwIf(delError);
  const shots = screenshots.filter((shot) => shot.src.trim());
  if (!shots.length) return;
  const { error } = await supabase.from("project_images").insert(
    shots.map((shot, index) => ({
      project_id: projectId,
      src: shot.src,
      alt: shot.alt,
      caption: shot.caption ?? null,
      sort_order: index,
    })),
  );
  throwIf(error);
}

export async function createProject(input: WebsiteProject) {
  const supabase = await adminClient();
  const existing = await listProjects();
  const slug = uniqueSlug(input.slug || input.title, existing.map((item) => item.slug));
  const { data, error } = await supabase
    .from("projects")
    .insert({ ...projectWrite({ ...input, slug }), sort_order: input.displayOrder || existing.length + 1 })
    .select("id, slug")
    .single();
  throwIf(error);
  if (!data) throw new Error("Project was not created.");
  await syncProjectImages(data.id, input.screenshots);
  const created = await getProjectBySlug(data.slug);
  if (!created) throw new Error("Project was not created.");
  return afterPublicWrite(created);
}

export async function updateProject(slug: string, input: WebsiteProject) {
  const supabase = await adminClient();
  const { data: current, error: findError } = await supabase.from("projects").select("id, slug").eq("slug", slug).maybeSingle();
  throwIf(findError);
  if (!current) return null;
  const existing = await listProjects();
  const nextSlug = uniqueSlug(input.slug || input.title || slug, existing.map((item) => item.slug), slug);
  const { error } = await supabase.from("projects").update(projectWrite({ ...input, slug: nextSlug })).eq("id", current.id);
  throwIf(error);
  await syncProjectImages(current.id, input.screenshots);
  return afterPublicWrite(await getProjectBySlug(nextSlug));
}

export async function deleteProject(slug: string) {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("projects").delete().eq("slug", slug).select("title").maybeSingle();
  throwIf(error);
  return afterPublicWrite(data);
}

export async function duplicateProject(slug: string) {
  const source = await getProjectBySlug(slug);
  if (!source) return null;
  return createProject({
    ...source,
    title: `${source.title} copy`,
    slug: `${source.slug}-copy`,
    featured: false,
    published: false,
  });
}

export async function reorderProjects(slugs: string[]) {
  const supabase = await adminClient();
  for (const [index, slug] of slugs.entries()) {
    const { error } = await supabase.from("projects").update({ sort_order: index + 1 }).eq("slug", slug);
    throwIf(error);
  }
  return afterPublicWrite(await listProjects());
}

export async function patchProject(
  slug: string,
  patch: Partial<Pick<WebsiteProject, "published" | "featured" | "displayOrder">>,
) {
  const supabase = await adminClient();
  const payload: Record<string, unknown> = {};
  if (patch.published !== undefined) payload.published = patch.published;
  if (patch.featured !== undefined) payload.featured = patch.featured;
  if (patch.displayOrder !== undefined) payload.sort_order = patch.displayOrder;
  if (!Object.keys(payload).length) return getProjectBySlug(slug);
  const { error } = await supabase.from("projects").update(payload).eq("slug", slug);
  throwIf(error);
  return afterPublicWrite(await getProjectBySlug(slug));
}

export async function listDemos() {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("demos").select(demoSelect).order("sort_order");
  throwIf(error);
  return (data as DemoRow[]).map(mapDemo);
}

export async function getDemoBySlug(slug: string) {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("demos").select(demoSelect).eq("slug", slug).maybeSingle();
  throwIf(error);
  return data ? mapDemo(data as DemoRow) : null;
}

async function syncDemoImages(demoId: string, preview: string) {
  const supabase = await adminClient();
  await supabase.from("demo_images").delete().eq("demo_id", demoId);
  if (!preview) return;
  const { error } = await supabase.from("demo_images").insert({
    demo_id: demoId,
    src: preview,
    alt: "Demo preview",
    sort_order: 0,
  });
  throwIf(error);
}

export async function createDemo(input: WebsiteDemo) {
  const supabase = await adminClient();
  const existing = await listDemos();
  const slug = uniqueSlug(input.slug || input.name, existing.map((item) => item.slug));
  const { data, error } = await supabase
    .from("demos")
    .insert(demoWrite({ ...input, slug }))
    .select("id, slug")
    .single();
  throwIf(error);
  if (!data) throw new Error("Demo was not created.");
  await syncDemoImages(data.id, input.preview);
  const created = await getDemoBySlug(data.slug);
  if (!created) throw new Error("Demo was not created.");
  return afterPublicWrite(created);
}

export async function updateDemo(slug: string, input: WebsiteDemo) {
  const supabase = await adminClient();
  const { data: current, error: findError } = await supabase.from("demos").select("id").eq("slug", slug).maybeSingle();
  throwIf(findError);
  if (!current) return null;
  const existing = await listDemos();
  const nextSlug = uniqueSlug(input.slug || input.name || slug, existing.map((item) => item.slug), slug);
  const { error } = await supabase.from("demos").update(demoWrite({ ...input, slug: nextSlug })).eq("id", current.id);
  throwIf(error);
  await syncDemoImages(current.id, input.preview);
  return afterPublicWrite(await getDemoBySlug(nextSlug));
}

export async function deleteDemo(slug: string) {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("demos").delete().eq("slug", slug).select("name").maybeSingle();
  throwIf(error);
  return afterPublicWrite(data);
}

export async function listPackages() {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("packages").select("*").order("sort_order");
  throwIf(error);
  return (data as PackageRow[]).map(mapPackage);
}

export async function getPackageBySlug(slug: string) {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("packages").select("*").eq("slug", slug).maybeSingle();
  throwIf(error);
  return data ? mapPackage(data as PackageRow) : null;
}

export async function createPackage(input: WebsitePackage) {
  const supabase = await adminClient();
  const existing = await listPackages();
  const slug = uniqueSlug(input.slug || input.name, existing.map((item) => item.slug));
  const { error } = await supabase.from("packages").insert(packageWrite({ ...input, slug }));
  throwIf(error);
  const created = await getPackageBySlug(slug);
  if (!created) throw new Error("Package was not created.");
  return afterPublicWrite(created);
}

export async function updatePackage(slug: string, input: WebsitePackage) {
  const supabase = await adminClient();
  const existing = await listPackages();
  const current = existing.find((item) => item.slug === slug);
  if (!current) return null;
  const nextSlug = uniqueSlug(input.slug || input.name || slug, existing.map((item) => item.slug), slug);
  const { error } = await supabase.from("packages").update(packageWrite({ ...input, slug: nextSlug })).eq("slug", slug);
  throwIf(error);
  return afterPublicWrite(await getPackageBySlug(nextSlug));
}

export async function deletePackage(slug: string) {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("packages").delete().eq("slug", slug).select("name").maybeSingle();
  throwIf(error);
  return afterPublicWrite(data);
}

export async function listServices() {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("services").select("*").order("sort_order");
  throwIf(error);
  return (data as ServiceRow[]).map(mapService);
}

export async function getServiceBySlug(slug: string) {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("services").select("*").eq("slug", slug).maybeSingle();
  throwIf(error);
  return data ? mapService(data as ServiceRow) : null;
}

export async function createService(input: StudioService) {
  const supabase = await adminClient();
  const existing = await listServices();
  const slug = uniqueSlug(input.slug || input.name, existing.map((item) => item.slug));
  const { error } = await supabase.from("services").insert(serviceWrite({ ...input, slug }));
  throwIf(error);
  const created = await getServiceBySlug(slug);
  if (!created) throw new Error("Service was not created.");
  return afterPublicWrite(created);
}

export async function updateService(slug: string, input: StudioService) {
  const supabase = await adminClient();
  const existing = await listServices();
  if (!existing.some((item) => item.slug === slug)) return null;
  const nextSlug = uniqueSlug(input.slug || input.name || slug, existing.map((item) => item.slug), slug);
  const { error } = await supabase.from("services").update(serviceWrite({ ...input, slug: nextSlug })).eq("slug", slug);
  throwIf(error);
  return afterPublicWrite(await getServiceBySlug(nextSlug));
}

export async function deleteService(slug: string) {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("services").delete().eq("slug", slug).select("name").maybeSingle();
  throwIf(error);
  return afterPublicWrite(data);
}

export async function getAbout() {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("profiles").select("*").limit(1).maybeSingle();
  throwIf(error);
  if (!data) {
    const { data: created, error: insertError } = await supabase
      .from("profiles")
      .insert(profileWrite({
        name: "",
        role: "",
        headline: "",
        basedIn: "",
        portrait: "",
        portraitAlt: "",
        availability: "",
        whatIDo: "",
        careAbout: "",
        biography: "",
        lead: "",
        body: "",
        personal: "",
        beyondWebTitle: "Beyond the Web",
        beyondWebLead: "",
        beyondWebItems: [],
        skillGroups: [],
        technologies: [],
        experience: [],
      }))
      .select("*")
      .single();
    throwIf(insertError);
    return mapProfile(created as ProfileRow);
  }
  return mapProfile(data as ProfileRow);
}

export async function saveAbout(about: AboutContent) {
  const supabase = await adminClient();
  const { data: existing } = await supabase.from("profiles").select("id").limit(1).maybeSingle();
  if (existing?.id) {
    const { error } = await supabase.from("profiles").update(profileWrite(about)).eq("id", existing.id);
    throwIf(error);
  } else {
    const { error } = await supabase.from("profiles").insert(profileWrite(about));
    throwIf(error);
  }
  return afterPublicWrite(await getAbout());
}

export async function getSocial() {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("social_links").select("platform, url").order("sort_order");
  throwIf(error);
  return mapSocial(data ?? []);
}

export async function saveSocial(social: SocialLinks) {
  const supabase = await adminClient();
  const platforms: (keyof SocialLinks)[] = ["instagram", "linkedin", "facebook", "github", "whatsapp"];
  for (const [index, platform] of platforms.entries()) {
    const { error } = await supabase.from("social_links").upsert(
      { platform, url: social[platform] ?? "", sort_order: index },
      { onConflict: "platform" },
    );
    throwIf(error);
  }
  return afterPublicWrite(await getSocial());
}

export async function getSettings() {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("site_settings").select("studio_email").limit(1).maybeSingle();
  throwIf(error);
  if (!data) {
    const { error: insertError } = await supabase.from("site_settings").insert({ studio_email: "" });
    throwIf(insertError);
    return { studioEmail: "" };
  }
  return { studioEmail: data.studio_email };
}

export async function saveSettings(studioEmail: string) {
  const supabase = await adminClient();
  const { data: existing } = await supabase.from("site_settings").select("id").limit(1).maybeSingle();
  if (existing?.id) {
    const { error } = await supabase.from("site_settings").update({ studio_email: studioEmail }).eq("id", existing.id);
    throwIf(error);
  } else {
    const { error } = await supabase.from("site_settings").insert({ studio_email: studioEmail });
    throwIf(error);
  }
  return afterPublicWrite(await getSettings());
}

export async function listEnquiries() {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("enquiries").select("*").order("created_at", { ascending: false });
  throwIf(error);
  return (data as EnquiryRow[]).map(mapEnquiry);
}

export async function getEnquiry(id: string) {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("enquiries").select("*").eq("id", id).maybeSingle();
  throwIf(error);
  return data ? mapEnquiry(data as EnquiryRow) : null;
}

export async function updateEnquiryStatus(id: string, status: EnquiryStatus) {
  const supabase = await adminClient();
  const { error } = await supabase.from("enquiries").update({ status }).eq("id", id);
  throwIf(error);
  return getEnquiry(id);
}

export async function getDashboard(): Promise<DashboardPayload> {
  const [projects, demos, packages, enquiries] = await Promise.all([
    listProjects(),
    listDemos(),
    listPackages(),
    listEnquiries(),
  ]);

  const recentActivity: ActivityItem[] = [
    ...enquiries.slice(0, 5).map((item) => ({
      id: item.id,
      at: item.date,
      action: "created",
      entity: "enquiry",
      summary: `Enquiry from ${item.name}`,
    })),
    ...projects.slice(0, 3).map((item) => ({
      id: `project-${item.slug}`,
      at: new Date().toISOString(),
      action: "updated",
      entity: "project",
      summary: `Project “${item.title}”`,
    })),
  ].slice(0, 10);

  return {
    totals: {
      projects: projects.length,
      demos: demos.length,
      packages: packages.length,
      enquiries: enquiries.length,
      featuredProjects: projects.filter((item) => item.featured).length,
      newEnquiries: enquiries.filter((item) => item.status === "New").length,
    },
    featuredProjects: projects.filter((item) => item.featured).slice(0, 6),
    recentActivity,
    recentEnquiries: enquiries.slice(0, 5),
  };
}

function missingSchema(error: { message?: string; code?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.code === "42703" ||
    /does not exist|schema cache|could not find/i.test(message)
  );
}

function statsWrite(item: PortfolioStat) {
  return {
    key: item.key,
    label: item.label.trim(),
    value: item.value.trim(),
    suffix: item.suffix,
    icon: item.icon,
    enabled: item.enabled,
    sort_order: item.sortOrder,
  };
}

async function readStatsFromSocial(supabase: Awaited<ReturnType<typeof adminClient>>) {
  const { data, error } = await supabase
    .from("social_links")
    .select("platform, url, sort_order")
    .like("platform", "stat_%");
  if (error || !data?.length) return null;
  const rows = data.map((row) => {
    try {
      const parsed = JSON.parse(row.url) as Record<string, unknown>;
      return {
        ...parsed,
        key: String(row.platform).replace(/^stat_/, ""),
        sortOrder: row.sort_order,
      };
    } catch {
      return null;
    }
  });
  return normalizePortfolioStats(rows.filter(Boolean));
}

async function writeStatsToSocial(supabase: Awaited<ReturnType<typeof adminClient>>, stats: PortfolioStat[]) {
  for (const item of stats) {
    const { error } = await supabase.from("social_links").upsert(
      {
        platform: `stat_${item.key}`,
        url: JSON.stringify({
          label: item.label,
          value: item.value,
          suffix: item.suffix,
          icon: item.icon,
          enabled: item.enabled,
        }),
        sort_order: 100 + item.sortOrder,
      },
      { onConflict: "platform" },
    );
    if (error && !missingSchema(error)) throwIf(error);
  }
}

async function readStatsFromSettings(supabase: Awaited<ReturnType<typeof adminClient>>) {
  const { data, error } = await supabase.from("site_settings").select("portfolio_stats").limit(1).maybeSingle();
  if (error || !data) return null;
  return normalizePortfolioStats((data as { portfolio_stats?: unknown }).portfolio_stats);
}

async function writeStatsToSettings(supabase: Awaited<ReturnType<typeof adminClient>>, stats: PortfolioStat[]) {
  const { data: existing } = await supabase.from("site_settings").select("id").limit(1).maybeSingle();
  if (existing?.id) {
    const { error } = await supabase
      .from("site_settings")
      .update({ portfolio_stats: stats })
      .eq("id", existing.id);
    if (error && !missingSchema(error)) throwIf(error);
    return;
  }
  const { error } = await supabase.from("site_settings").insert({ studio_email: "", portfolio_stats: stats });
  if (error && !missingSchema(error)) throwIf(error);
}

export async function getPortfolioStats(): Promise<PortfolioStat[]> {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("portfolio_stats").select("*").order("sort_order", { ascending: true });

  if (!error && data?.length) {
    return normalizePortfolioStats(data);
  }

  if (!error && !data?.length) {
    const seeded = normalizePortfolioStats(defaultPortfolioStats);
    for (const item of seeded) {
      const { error: insertError } = await supabase.from("portfolio_stats").upsert(statsWrite(item), { onConflict: "key" });
      throwIf(insertError);
    }
    await writeStatsToSettings(supabase, seeded);
    await writeStatsToSocial(supabase, seeded);
    return seeded;
  }

  const fromSettings = await readStatsFromSettings(supabase);
  if (fromSettings?.some((item) => item.value.trim())) return fromSettings;
  const fromSocial = await readStatsFromSocial(supabase);
  if (fromSocial?.some((item) => item.value.trim())) return fromSocial;
  return normalizePortfolioStats(defaultPortfolioStats);
}

export async function savePortfolioStats(input: unknown) {
  const message = validatePortfolioStats(input);
  if (message) throw new Error(message);
  const stats = normalizePortfolioStats(input).map((item, index) => ({
    ...item,
    sortOrder: index + 1,
  }));

  const supabase = await adminClient();
  const { error } = await supabase.from("portfolio_stats").select("key").limit(1);

  if (!error) {
    for (const item of stats) {
      const { error: writeError } = await supabase
        .from("portfolio_stats")
        .upsert(statsWrite(item), { onConflict: "key" });
      throwIf(writeError);
    }
  } else if (!missingSchema(error)) {
    throwIf(error);
  }

  await writeStatsToSettings(supabase, stats);
  await writeStatsToSocial(supabase, stats);
  return afterPublicWrite(stats);
}

const WA_STORE_KEY = "wa_float";

async function readWhatsAppStore(supabase: Awaited<ReturnType<typeof adminClient>>) {
  const { data: settings } = await supabase.from("site_settings").select("whatsapp_button").limit(1).maybeSingle();
  const fromSettings = (settings as { whatsapp_button?: unknown } | null)?.whatsapp_button;

  const { data: row } = await supabase
    .from("social_links")
    .select("url")
    .eq("platform", WA_STORE_KEY)
    .maybeSingle();
  let fromLink: unknown = null;
  if (row?.url) {
    try {
      fromLink = JSON.parse(row.url);
    } catch {
      fromLink = null;
    }
  }

  const stored =
    fromSettings && typeof fromSettings === "object" && Object.keys(fromSettings as object).length > 0
      ? fromSettings
      : fromLink;
  const social = await getSocial();
  return normalizeWhatsAppButton(stored, social.whatsapp);
}

export async function getWhatsAppButton(): Promise<WhatsAppButtonConfig> {
  const supabase = await adminClient();
  return readWhatsAppStore(supabase);
}

export async function saveWhatsAppButton(input: unknown) {
  const message = validateWhatsAppButton(input);
  if (message) throw new Error(message);
  const config = normalizeWhatsAppButton(input);
  const supabase = await adminClient();

  const { data: existing } = await supabase.from("site_settings").select("id").limit(1).maybeSingle();
  if (existing?.id) {
    const { error } = await supabase
      .from("site_settings")
      .update({ whatsapp_button: config })
      .eq("id", existing.id);
    if (error && !missingSchema(error)) throwIf(error);
  }

  const { error: linkError } = await supabase.from("social_links").upsert(
    {
      platform: WA_STORE_KEY,
      url: JSON.stringify(config),
      sort_order: 90,
    },
    { onConflict: "platform" },
  );
  if (linkError && !missingSchema(linkError)) throwIf(linkError);

  return afterPublicWrite(config);
}
