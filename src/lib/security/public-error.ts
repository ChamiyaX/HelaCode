/** Intentional validation / auth messages safe to show clients. */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

const unsafePattern =
  /supabase|postgres|postgrest|schema|relation|permission|jwt|service.?role|stack|at\s+\//i;
const dbLeakPattern =
  /violates|constraint|duplicate key|foreign key|column|table "|null value|syntax error|PGRST|undefined_column|undefined_table/i;

/**
 * Map unexpected errors to stable client messages; log details server-side.
 * Only UserFacingError (or an explicit allowlist of short UX phrases) is returned.
 */
export function logAndPublicError(
  scope: string,
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  console.error(`[${scope}]`, error instanceof Error ? error.message : error);

  if (error instanceof UserFacingError) {
    const message = error.message.trim();
    if (message.length > 0 && message.length < 200 && !unsafePattern.test(message) && !dbLeakPattern.test(message)) {
      return message;
    }
    return fallback;
  }

  if (error instanceof Error) {
    const message = error.message.trim();
    if (
      message.length > 0 &&
      message.length < 160 &&
      !unsafePattern.test(message) &&
      !dbLeakPattern.test(message) &&
      /^(This |Please |Choose |Enter |Confirm |Type |Keep |Sign |Add |Use |Files |Each |Invalid |Not |Unauthorized|Forbidden)/i.test(
        message,
      )
    ) {
      return message;
    }
  }

  return fallback;
}
