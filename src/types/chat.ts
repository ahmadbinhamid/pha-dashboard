// Storefront live chat; mirrors the server Conversation/ChatMessage shapes.

export type ConversationStatus = "bot" | "open" | "pending" | "closed";
export type ChatSender = "visitor" | "staff" | "bot" | "system";
export type ChatTopic = "product" | "order" | "stock" | "general";
export type ChatAvailabilityMode = "hours" | "staff_online" | "always";
export type ConversationCloseReason = "manual" | "inactive";
// Stored statuses plus "active" (open + pending), "inactive" and "all".
export type ConversationStatusFilter = ConversationStatus | "active" | "inactive" | "all";
export type ConversationAssignedFilter = "me" | "unassigned";

export interface ChatCustomer {
  name: string;
  email: string;
  phone: string;
}

export interface ChatPerson {
  _id: string;
  first_name: string;
  last_name: string;
}

export interface ConversationSummary {
  _id: string;
  status: ConversationStatus;
  bot_step: "topic" | "contact" | "details" | "handoff";
  topic: ChatTopic | null;
  customer: ChatCustomer;
  assigned_to: ChatPerson | null;
  page_url: string;
  last_message_at: string;
  last_message_preview: string;
  last_sender: ChatSender | null;
  unread_by_staff: number;
  closed_at: string | null;
  close_reason: ConversationCloseReason | null;
  created_at: string;
}

// A shared stock listing, resolved to its public storefront page.
export interface ChatStockLink {
  product_id: string;
  title: string;
  subtitle: string | null;
  url: string;
  image_url: string | null;
}

export interface ChatMessage {
  _id: string;
  conversation_id: string;
  sender: ChatSender;
  body: string;
  options: { value: string; label: string }[];
  prompt: string | null;
  author_name: string | null;
  links?: ChatStockLink[];
  created_at: string;
}

export interface ConversationThread {
  conversation: ConversationSummary;
  messages: ChatMessage[];
}

export interface ConversationListParams {
  page: number;
  limit: number;
  status?: ConversationStatusFilter;
  assigned?: ConversationAssignedFilter;
  search?: string;
}

// PATCH /chat/conversations/:id: only the keys sent change.
export interface ConversationUpdate {
  status?: Exclude<ConversationStatus, "bot">;
  assigned_to?: string | null;
}

export interface StaffMessagePayload {
  body: string;
  product_ids: string[];
}

export type StockShareBlock = "draft" | "unpublished" | "out_of_stock";

export interface ChatStockResult {
  _id: string;
  sku: string | null;
  title: string;
  make: string | null;
  model: string | null;
  year: string | null;
  image_url: string | null;
  stock_status: "in_stock" | "low_stock" | "out_of_stock";
  stock_count: number | null;
  shareable: boolean;
  share_block: StockShareBlock | null;
  share_block_message: string | null;
}

export interface ChatAssignee {
  _id: string;
  name: string;
  email: string;
}

export interface ChatHours {
  // 0 = Sunday.
  day: number;
  open: string;
  close: string;
}

export interface ChatSettings {
  enabled: boolean;
  bot_name: string;
  greeting: string;
  offline_message: string;
  availability_mode: ChatAvailabilityMode;
  timezone: string;
  hours: ChatHours[];
  email_offline_replies: boolean;
}

export type ChatSettingsPayload = Partial<ChatSettings>;

export interface ChatTypingEvent {
  conversation_id: string;
  sender: ChatSender;
  typing: boolean;
}
