/**
 * Client portal login check. Server only.
 *
 * A project signs in with its reference and the phone saved at onboarding.
 * There is no password and no OTP. This does not query the database.
 * The route that looks up a project must use the service role on the server,
 * compare with projectLoginMatches, and rate-limit attempts.
 */

const projectReferencePattern = /^HC-[0-9]{4}-[0-9]{3,}$/;

export function normalizeLoginPhone(value: string) {
  return value.replace(/\D/g, "");
}

export function normalizeProjectReference(value: string) {
  return value.trim().toUpperCase();
}

export function isProjectReference(value: string) {
  return projectReferencePattern.test(normalizeProjectReference(value));
}

export function projectLoginMatches(
  project: { reference: string; phoneDigits: string },
  input: { reference: string; phone: string },
) {
  const phone = normalizeLoginPhone(input.phone);
  const reference = normalizeProjectReference(input.reference);
  if (!projectReferencePattern.test(reference)) return false;
  if (!/^[0-9]{8,15}$/.test(phone)) return false;
  if (!/^[0-9]{8,15}$/.test(project.phoneDigits)) return false;
  return project.reference === reference && project.phoneDigits === phone;
}
