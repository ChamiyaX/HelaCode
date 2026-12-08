import { getAdminSession, isAdminAuthConfigured } from "@/server/cms/auth";
import { createAuthRouteClient, getMfaState, isAdminUser, jsonReply } from "@/server/security/admin-auth";

export async function GET(request: Request) {
  const configured = isAdminAuthConfigured();
  const session = configured ? await getAdminSession() : null;
  if (session) {
    return jsonReply({
      authenticated: true,
      email: session.email,
      configured,
      expiresAt: session.expiresAt,
      mfaRequired: false,
    });
  }

  // Password step done but the authenticator code is still outstanding.
  let mfaRequired = false;
  if (configured) {
    const { supabase } = createAuthRouteClient(request);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user && (await isAdminUser(supabase, user.id))) {
      const mfa = await getMfaState(supabase);
      mfaRequired = mfa.enrolled && !mfa.satisfied;
    }
  }

  return jsonReply({ authenticated: false, email: null, configured, expiresAt: null, mfaRequired });
}
