export const clientMessageKinds = ["question", "feedback", "requirements", "revision"] as const;
export type ClientMessageKind = (typeof clientMessageKinds)[number];

export const messageKinds = [...clientMessageKinds, "reply", "general"] as const;
export type MessageKind = (typeof messageKinds)[number];

export const messageKindLabels: Record<MessageKind, string> = {
  question: "Question",
  feedback: "Feedback",
  requirements: "Requirements",
  revision: "Revision request",
  reply: "Reply",
  general: "Message",
};

export type MessageSenderType = "CLIENT" | "ADMIN";

export type MessageAttachment = {
  id: string;
  name: string;
  sizeLabel: string;
  mimeType: string;
};

export type ProjectMessage = {
  id: string;
  projectId: string;
  senderName: string;
  senderType: MessageSenderType;
  kind: MessageKind;
  kindLabel: string;
  body: string;
  attachment: MessageAttachment | null;
  createdAt: string;
  readAt: string | null;
  unread: boolean;
};

export type MessageConversation = {
  projectId: string;
  projectReference: string;
  projectName: string;
  clientName: string;
  lastMessage: string;
  lastMessageAt: string;
  lastSenderType: MessageSenderType;
  unreadCount: number;
};

export function isClientMessageKind(value: string): value is ClientMessageKind {
  return (clientMessageKinds as readonly string[]).includes(value);
}

export function isMessageKind(value: string): value is MessageKind {
  return (messageKinds as readonly string[]).includes(value);
}

export function previewMessage(body: string, max = 100) {
  const text = body.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}
