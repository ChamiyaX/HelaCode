import { createClient } from "@supabase/supabase-js";
import { aboutProfile, aboutStory, beyondWeb, experience, skillGroups, technologies } from "../src/lib/about";
import { demos } from "../src/lib/demos";
import { packages } from "../src/lib/packages";
import { projects } from "../src/lib/projects";
import { services } from "../src/lib/services";
import { siteConfig } from "../src/lib/site";
import { demoWrite, packageWrite, profileWrite, projectWrite, serviceWrite } from "../src/lib/data/mappers";

function clean(value: string | undefined) {
  return (value ?? "").trim().replace(/^["']|["']$/g, "").trim().replace(/\/+$/, "").replace(/\/rest\/v1$/i, "");
}

const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
const key = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function main() {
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

const { data: profile, error: profileReadError } = await supabase.from("profiles").select("id").limit(1).maybeSingle();
if (profileReadError) throw new Error(profileReadError.message);
if (profile?.id) {
  const { error } = await supabase.from("profiles").update(about).eq("id", profile.id);
  if (error) throw new Error(error.message);
} else {
  const { error } = await supabase.from("profiles").insert(about);
  if (error) throw new Error(error.message);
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
for (const [platform, socialUrl, sort_order] of social) {
  const { error } = await supabase.from("social_links").upsert({ platform, url: socialUrl, sort_order }, { onConflict: "platform" });
  if (error) throw new Error(error.message);
}

for (const [index, project] of projects.entries()) {
  const { data, error } = await supabase
    .from("projects")
    .upsert({ ...projectWrite(project), sort_order: project.displayOrder || index + 1 }, { onConflict: "slug" })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Project seed failed.");
  await supabase.from("project_images").delete().eq("project_id", data.id);
  if (project.screenshots.length) {
    const { error: imageError } = await supabase.from("project_images").insert(
      project.screenshots.map((shot, shotIndex) => ({
        project_id: data.id,
        src: shot.src,
        alt: shot.alt,
        caption: shot.caption ?? null,
        sort_order: shotIndex,
      })),
    );
    if (imageError) throw new Error(imageError.message);
  }
}

for (const [index, demo] of demos.entries()) {
  const { data, error } = await supabase
    .from("demos")
    .upsert({ ...demoWrite(demo), sort_order: index }, { onConflict: "slug" })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Demo seed failed.");
  await supabase.from("demo_images").delete().eq("demo_id", data.id);
  if (demo.preview) {
    const { error: imageError } = await supabase.from("demo_images").insert({
      demo_id: data.id,
      src: demo.preview,
      alt: `${demo.name} preview`,
      sort_order: 0,
    });
    if (imageError) throw new Error(imageError.message);
  }
}

for (const [index, pkg] of packages.entries()) {
  const { error } = await supabase.from("packages").upsert({ ...packageWrite(pkg), sort_order: index }, { onConflict: "slug" });
  if (error) throw new Error(error.message);
}

for (const [index, service] of services.entries()) {
  const { error } = await supabase.from("services").upsert({ ...serviceWrite(service), sort_order: index }, { onConflict: "slug" });
  if (error) throw new Error(error.message);
}

const counts = await Promise.all([
  supabase.from("projects").select("id", { count: "exact", head: true }),
  supabase.from("packages").select("id", { count: "exact", head: true }),
  supabase.from("services").select("id", { count: "exact", head: true }),
  supabase.from("demos").select("id", { count: "exact", head: true }),
  supabase.from("profiles").select("id", { count: "exact", head: true }),
]);

console.log("Synced catalog into Supabase");
console.log("projects", counts[0].count);
console.log("packages", counts[1].count);
console.log("services", counts[2].count);
console.log("demos", counts[3].count);
console.log("profiles", counts[4].count);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
