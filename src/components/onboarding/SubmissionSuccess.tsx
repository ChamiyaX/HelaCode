"use client";

import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import type { SubmissionEstimate } from "@/lib/pricing/submission";
import { portalRoute } from "@/lib/routes";

export function SubmissionSuccess({
  reference,
  phone,
  estimate,
  accessCode,
}: {
  reference: string;
  phone: string;
  estimate: SubmissionEstimate;
  accessCode?: string;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="border-t border-gold/40 pt-10"
    >
      <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-gold">Project submitted</p>
      <Heading as="h2" size="lg" className="mt-4 max-w-2xl">
        Project Submitted Successfully
      </Heading>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-cool">
        Your brief is with HelaCode. Save the details below — you will need them for the Client Portal. The access code
        is shown once.
      </p>

      <dl className="mt-10 max-w-xl divide-y divide-white/[0.08] border-y border-white/[0.08]">
        <div className="grid gap-1 py-5 sm:grid-cols-[0.9fr_1.1fr] sm:gap-8">
          <dt className="text-sm text-cool">Project Reference</dt>
          <dd className="font-mono text-lg tracking-wide text-soft">{reference}</dd>
        </div>
        <div className="grid gap-1 py-5 sm:grid-cols-[0.9fr_1.1fr] sm:gap-8">
          <dt className="text-sm text-cool">Phone Number</dt>
          <dd className="text-lg text-soft">{phone}</dd>
        </div>
        {accessCode ? (
          <div className="grid gap-1 py-5 sm:grid-cols-[0.9fr_1.1fr] sm:gap-8">
            <dt className="text-sm text-cool">Portal Access Code</dt>
            <dd className="font-mono text-lg tracking-[0.18em] text-gold">{accessCode}</dd>
          </div>
        ) : (
          <div className="grid gap-1 py-5 sm:grid-cols-[0.9fr_1.1fr] sm:gap-8">
            <dt className="text-sm text-cool">Portal Access Code</dt>
            <dd className="text-sm leading-relaxed text-cool">
              This code was shown once at submission. If you no longer have it, contact HelaCode to request a new
              portal access code for this reference.
            </dd>
          </div>
        )}
        <div className="grid gap-1 py-5 sm:grid-cols-[0.9fr_1.1fr] sm:gap-8">
          <dt className="text-sm text-cool">Estimated Project Cost</dt>
          <dd className="font-display text-2xl tracking-tight text-gold">{estimate.display}</dd>
        </div>
      </dl>

      <p className="mt-8 max-w-xl text-sm leading-relaxed text-cool">
        Keep your reference, phone, and access code private. Anyone with all three can open this project in the portal.
      </p>

      <div className="mt-10">
        <Button href={portalRoute} size="lg">
          Go to Client Portal
        </Button>
      </div>
    </motion.div>
  );
}
