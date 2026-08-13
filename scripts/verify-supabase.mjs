/**
 * Live permission checks against a configured Supabase project.
 * Skips when env vars are missing.
 *
 *   node --env-file=.env.local scripts/verify-supabase.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function main() {
  if (!url || !anon) {
    console.log("SKIP: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY");
    process.exit(0);
  }

  const supabase = createClient(url, anon, { auth: { persistSession: false } });
  const results = [];

  const { error: readError } = await supabase.from("projects").select("slug").limit(1);
  results.push(["anon read projects", !readError]);

  const { error: enquiryRead } = await supabase.from("enquiries").select("id").limit(1);
  results.push(["anon cannot read enquiries", Boolean(enquiryRead)]);

  const { error: insertError } = await supabase.from("projects").insert({
    slug: "__permission_probe__",
    title: "probe",
  });
  results.push(["anon cannot insert projects", Boolean(insertError)]);

  const { error: enquiryInsert } = await supabase.from("enquiries").insert({
    name: "probe",
    email: "probe@example.com",
    message: "permission probe should fail",
  });
  results.push(["anon cannot insert enquiries", Boolean(enquiryInsert)]);

  for (const [label, ok] of results) {
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  }

  if (results.some(([, ok]) => !ok)) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
