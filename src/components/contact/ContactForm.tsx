"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { budgetRanges } from "@/lib/contact";
import { cn } from "@/lib/cn";

type FormStatus = "idle" | "submitting" | "success" | "error";

type ContactFormProps = {
  defaultPackage?: string;
  defaultDemo?: string;
  defaultWebsiteType?: string;
  defaultProject?: string;
};

const fieldClass =
  "mt-2 min-h-12 w-full border-0 border-b border-white/10 bg-transparent py-3 text-base text-soft outline-none transition-colors placeholder:text-muted focus:border-gold disabled:opacity-60";

export function ContactForm({
  defaultPackage = "",
  defaultDemo = "",
  defaultWebsiteType = "",
  defaultProject = "",
}: ContactFormProps) {
  const { packages, demos, services, projects } = useCatalog();
  const startedAt = useRef(0);
  const [pkg, setPkg] = useState(defaultPackage);
  const [demo, setDemo] = useState(defaultDemo);
  const [websiteType, setWebsiteType] = useState(defaultWebsiteType);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const selectedPackage = useMemo(() => packages.find((item) => item.slug === pkg), [packages, pkg]);
  const selectedDemo = useMemo(() => demos.find((item) => item.slug === demo), [demos, demo]);
  const selectedProject = defaultProject
    ? projects.find((item) => item.slug === defaultProject)
    : undefined;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    setError("");

    const data = new FormData(event.currentTarget);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      phone: String(data.get("phone") ?? ""),
      company: String(data.get("company") ?? ""),
      websiteType: String(data.get("websiteType") ?? ""),
      package: String(data.get("package") ?? ""),
      demo: String(data.get("demo") ?? ""),
      budget: String(data.get("budget") ?? ""),
      description: String(data.get("description") ?? ""),
      project: defaultProject,
      startedAt: startedAt.current,
      website: String(data.get("website") ?? ""),
    };

    try {
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok?: boolean; error?: string };

      if (!response.ok || !result.ok) {
        setError(result.error ?? "The brief could not be sent. Please try again.");
        setStatus("error");
        return;
      }

      setStatus("success");
    } catch {
      setError("The connection dropped. Please try again in a moment.");
      setStatus("error");
    }
  }

  return (
    <div>
      <AnimatePresence mode="wait">
        {status === "success" ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="border-t border-violet pt-8"
          >
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
              Received
            </p>
            <Heading as="h2" size="lg" className="mt-4">
              The brief is in my hands.
            </Heading>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-cool">
              Thank you. I read every inquiry personally and will reply with next steps
              — usually within one or two working days.
            </p>
            <div className="mt-8">
              <Button href="/work" variant="secondary">
                Meanwhile, the work
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            onSubmit={onSubmit}
            className="space-y-8"
            noValidate
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {(selectedPackage || selectedDemo || selectedProject) && (
              <div className="space-y-3 border-l-2 border-amber pl-4">
                {selectedPackage ? (
                  <p className="text-sm text-soft">
                    Package: <span className="font-medium">{selectedPackage.name}</span>
                  </p>
                ) : null}
                {selectedDemo ? (
                  <p className="text-sm text-soft">
                    Demo: <span className="font-medium">{selectedDemo.name}</span>
                  </p>
                ) : null}
                {selectedProject ? (
                  <p className="text-sm text-soft">
                    Inspired by:{" "}
                    <span className="font-medium">{selectedProject.title}</span>
                  </p>
                ) : null}
              </div>
            )}

            <div className="grid gap-8 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                  Name
                </span>
                <input
                  required
                  id="contact-name"
                  name="name"
                  autoComplete="name"
                  aria-required="true"
                  aria-invalid={status === "error"}
                  disabled={status === "submitting"}
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                  Email
                </span>
                <input
                  required
                  id="contact-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  aria-required="true"
                  aria-invalid={status === "error"}
                  disabled={status === "submitting"}
                  className={fieldClass}
                />
              </label>
            </div>

            <div className="grid gap-8 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                  WhatsApp / Phone
                </span>
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  disabled={status === "submitting"}
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                  Business / Company
                </span>
                <input
                  name="company"
                  autoComplete="organization"
                  disabled={status === "submitting"}
                  className={fieldClass}
                />
              </label>
            </div>

            <label className="block">
              <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                Project type
              </span>
              <select
                name="websiteType"
                value={websiteType}
                onChange={(event) => setWebsiteType(event.target.value)}
                disabled={status === "submitting"}
                className={cn(fieldClass, "appearance-none")}
              >
                <option value="">Not sure yet</option>
                {services.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-8 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                  Selected package
                </span>
                <select
                  name="package"
                  value={pkg}
                  onChange={(event) => setPkg(event.target.value)}
                  disabled={status === "submitting"}
                  className={cn(fieldClass, "appearance-none")}
                >
                  <option value="">Not sure yet</option>
                  {packages.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              {demos.length > 0 ? (
                <label className="block">
                  <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                    Inspired by a demo
                  </span>
                  <select
                    name="demo"
                    value={demo}
                    onChange={(event) => setDemo(event.target.value)}
                    disabled={status === "submitting"}
                    className={cn(fieldClass, "appearance-none")}
                  >
                    <option value="">None</option>
                    {demos.map((item) => (
                      <option key={item.slug} value={item.slug}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : demo ? (
                <input type="hidden" name="demo" value={demo} />
              ) : null}
            </div>

            <label className="block">
              <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                Budget range
              </span>
              <select
                name="budget"
                disabled={status === "submitting"}
                className={cn(fieldClass, "appearance-none")}
                defaultValue=""
              >
                <option value="">Not sure yet</option>
                {budgetRanges.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                Message
              </span>
              <textarea
                required
                id="contact-description"
                name="description"
                rows={6}
                aria-required="true"
                aria-invalid={status === "error"}
                aria-describedby={status === "error" && error ? "contact-form-error" : undefined}
                disabled={status === "submitting"}
                className={cn(fieldClass, "resize-y")}
                placeholder="What should the website do, and for whom?"
              />
            </label>

            <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden>
              <label>
                Website
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </label>
            </div>

            <div aria-live="assertive">
              {status === "error" && error ? (
                <p id="contact-form-error" className="mb-4 text-sm text-danger" role="alert">
                  {error}
                </p>
              ) : null}
            </div>

            <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={status === "submitting"}>
              {status === "submitting" ? "Sending the brief…" : "Send the brief"}
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
