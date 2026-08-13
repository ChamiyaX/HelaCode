import { revalidatePath, revalidateTag } from "next/cache";

/** Bust the public site cache after an admin write. */
export function revalidatePublicSite() {
  revalidateTag("public-catalog", "max");
  revalidatePath("/", "layout");
  revalidatePath("/work");
  revalidatePath("/about");
  revalidatePath("/services");
  revalidatePath("/packages");
  revalidatePath("/contact");
  revalidatePath("/sitemap.xml");
}
