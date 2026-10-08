import {
  getNotificationChannel,
  listNotificationChannels,
} from "@/lib/notifications/channels";
import type {
  ChannelState,
  NotificationChannel,
  NotificationKind,
  NotifyInput,
  OutboundNotification,
} from "@/lib/notifications/types";
import { createServiceClient } from "@/lib/supabase/service";

import "@/lib/notifications/telegram";

async function resolveClientId(projectId: string | null | undefined): Promise<string | null> {
  if (!projectId) return null;
  try {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from("client_projects")
      .select("client_id")
      .eq("id", projectId)
      .maybeSingle();
    return (data?.client_id as string | null) ?? null;
  } catch {
    return null;
  }
}

async function deliverChannels(
  outbound: OutboundNotification,
  channels: NotificationChannel[],
): Promise<ChannelState> {
  const state: ChannelState = { in_app: "delivered" };

  for (const channel of channels) {
    if (channel === "in_app") continue;
    const adapter = getNotificationChannel(channel);
    if (!adapter) {
      state[channel] = "skipped";
      continue;
    }
    try {
      const enabled = await adapter.enabled();
      if (!enabled) {
        state[channel] = "skipped";
        continue;
      }
      await adapter.send(outbound);
      state[channel] = "delivered";
    } catch (error) {
      state[channel] = "failed";
      console.error("[notifications]", channel, error instanceof Error ? error.message : error);
    }
  }

  // Ensure registered-but-unused channels appear as skipped for observability.
  for (const adapter of listNotificationChannels()) {
    if (state[adapter.channel] === undefined) state[adapter.channel] = "skipped";
  }

  return state;
}

/**
 * Create in-app notification rows and run optional outbound channel adapters.
 * Never throws to callers — notification failures must not break business actions.
 */
export async function notify(input: NotifyInput): Promise<void> {
  try {
    const title = input.title.trim();
    if (!title || !input.targets.length) return;

    const body = (input.body ?? "").trim();
    const channels = input.channels?.length ? input.channels : (["in_app"] as NotificationChannel[]);
    const supabase = createServiceClient();

    for (const target of input.targets) {
      const projectId = target.projectId ?? null;
      let clientId = target.clientId ?? null;
      if (target.audience === "client" && !projectId) {
        console.error("[notifications] client audience requires projectId");
        continue;
      }
      if (target.audience === "client" && !clientId) {
        clientId = await resolveClientId(projectId);
      }

      const href = (target.href ?? "").trim();
      const { data, error } = await supabase
        .from("notifications")
        .insert({
          audience: target.audience,
          kind: input.kind,
          project_id: projectId,
          client_id: clientId,
          title,
          body,
          href,
          meta: input.meta ?? {},
          channel_state: { in_app: "pending" },
        })
        .select("id")
        .single();

      if (error || !data) {
        console.error("[notifications]", error?.message ?? "insert failed");
        continue;
      }

      const outbound: OutboundNotification = {
        id: data.id as string,
        kind: input.kind,
        audience: target.audience,
        title,
        body,
        href,
        projectId,
        clientId,
        meta: input.meta ?? {},
      };

      const channelState = await deliverChannels(outbound, channels);
      await supabase.from("notifications").update({ channel_state: channelState }).eq("id", outbound.id);
    }
  } catch (error) {
    console.error("[notifications]", error instanceof Error ? error.message : error);
  }
}

/** Convenience: notify all admins (broadcast audience=admin). */
export async function notifyAdmins(input: {
  kind: NotificationKind;
  title: string;
  body?: string;
  projectId?: string | null;
  href?: string;
  meta?: Record<string, unknown>;
  channels?: NotificationChannel[];
}) {
  await notify({
    kind: input.kind,
    title: input.title,
    body: input.body,
    meta: input.meta,
    channels: input.channels ?? ["in_app", "telegram"],
    targets: [
      {
        audience: "admin",
        projectId: input.projectId,
        href: input.href ?? "/admin",
      },
    ],
  });
}

/** Convenience: notify the client for one project. */
export async function notifyClient(input: {
  kind: NotificationKind;
  title: string;
  body?: string;
  projectId: string;
  href?: string;
  meta?: Record<string, unknown>;
  channels?: NotificationChannel[];
}) {
  await notify({
    kind: input.kind,
    title: input.title,
    body: input.body,
    meta: input.meta,
    channels: input.channels,
    targets: [
      {
        audience: "client",
        projectId: input.projectId,
        href: input.href ?? "/portal/project",
      },
    ],
  });
}
