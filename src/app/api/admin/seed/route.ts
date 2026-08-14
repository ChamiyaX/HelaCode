import { NextResponse } from "next/server";
import { aboutProfile, aboutStory, beyondWeb, experience, skillGroups, technologies } from "@/lib/about";
import { demos } from "@/lib/demos";
import { packages } from "@/lib/packages";
import { projects } from "@/lib/projects";
import { services } from "@/lib/services";
import { defaultPortfolioStats } from "@/lib/stats";
import { siteConfig } from "@/lib/site";
import { isServiceRoleConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";
import { demoWrite, packageWrite, profileWrite, projectWrite, serviceWrite } from "@/lib/data/mappers";
import { requireAdmin } from "@/server/cms/auth";
import { revalidatePublicSite } from "@/server/cms/revalidate";

export async function POST() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      { error: "Set SUPABASE_SERVICE_ROLE_KEY on the server to seed." },
      { status: 503 },
    );
  }

  const supabase = createServiceClient();

  const about = profileWrite({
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
  });

  const { data: profile } = await supabase.from("profiles").select("id").limit(1).maybeSingle();
  if (profile?.id) {
    const { error } = await supabase.from("profiles").update(about).eq("id", profile.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else {
    const { error } = await supabase.from("profiles").insert(about);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: settings } = await supabase.from("site_settings").select("id").limit(1).maybeSingle();
  if (settings?.id) {
    await supabase.from("site_settings").update({ studio_email: siteConfig.contact.email }).eq("id", settings.id);
  } else {
    await supabase.from("site_settings").insert({ studio_email: siteConfig.contact.email });
  }

  const social = [
    ["instagram", siteConfig.profiles.instagram, 0],
    ["linkedin", siteConfig.profiles.linkedin, 1],
    ["facebook", siteConfig.profiles.facebook, 2],
    ["github", siteConfig.profiles.github, 3],
    ["whatsapp", siteConfig.profiles.whatsapp, 4],
  ] as const;
  for (const [platform, url, sort_order] of social) {
    await supabase.from("social_links").upsert({ platform, url, sort_order }, { onConflict: "platform" });
  }

  for (const [index, project] of projects.entries()) {
    const { data, error } = await supabase
      .from("projects")
      .upsert({ ...projectWrite(project), sort_order: project.displayOrder || index + 1 }, { onConflict: "slug" })
      .select("id")
      .single();
    if (error || !data) return NextResponse.json({ error: error?.message ?? "Project seed failed." }, { status: 500 });
    await supabase.from("project_images").delete().eq("project_id", data.id);
    if (project.screenshots.length) {
      await supabase.from("project_images").insert(
        project.screenshots.map((shot, shotIndex) => ({
          project_id: data.id,
          src: shot.src,
          alt: shot.alt,
          caption: shot.caption ?? null,
          sort_order: shotIndex,
        })),
      );
    }
  }

  for (const [index, demo] of demos.entries()) {
    const { data, error } = await supabase
      .from("demos")
      .upsert({ ...demoWrite(demo), sort_order: index }, { onConflict: "slug" })
      .select("id")
      .single();
    if (error || !data) return NextResponse.json({ error: error?.message ?? "Demo seed failed." }, { status: 500 });
    await supabase.from("demo_images").delete().eq("demo_id", data.id);
    if (demo.preview) {
      await supabase.from("demo_images").insert({
        demo_id: data.id,
        src: demo.preview,
        alt: `${demo.name} preview`,
        sort_order: 0,
      });
    }
  }

  for (const [index, pkg] of packages.entries()) {
    const { error } = await supabase
      .from("packages")
      .upsert({ ...packageWrite(pkg), sort_order: index }, { onConflict: "slug" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  for (const [index, service] of services.entries()) {
    const { error } = await supabase
      .from("services")
      .upsert({ ...serviceWrite(service), sort_order: index }, { onConflict: "slug" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: existingStats } = await supabase.from("portfolio_stats").select("key");
  if (!existingStats?.length) {
    for (const item of defaultPortfolioStats) {
      await supabase.from("portfolio_stats").upsert(
        {
          key: item.key,
          label: item.label,
          value: item.value,
          suffix: item.suffix,
          icon: item.icon,
          enabled: item.enabled,
          sort_order: item.sortOrder,
        },
        { onConflict: "key" },
      );
    }
  }

  revalidatePublicSite();
  return NextResponse.json({ ok: true });
}
