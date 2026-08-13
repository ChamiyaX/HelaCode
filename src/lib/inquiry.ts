export function contactInquiryPath(input?: {
  package?: string;
  service?: string;
  project?: string;
  demo?: string;
}) {
  const params = new URLSearchParams();

  if (input?.package) {
    params.set("package", input.package);
  }

  if (input?.service) {
    params.set("service", input.service);
  }

  if (input?.project) {
    params.set("project", input.project);
  }

  if (input?.demo) {
    params.set("demo", input.demo);
  }

  const query = params.toString();
  return query ? `/contact?${query}` : "/contact";
}
