import { apiClient } from "./client";
import type { BeResponse, PaginatedData } from "./base";
import type {
  ChatAssignee,
  ChatMessage,
  ChatSettings,
  ChatSettingsPayload,
  ChatStockResult,
  ConversationListParams,
  ConversationSummary,
  ConversationThread,
  ConversationUpdate,
  StaffMessagePayload,
} from "@/types/chat";

export const CHAT_QUERY_KEY = ["chat"] as const;
export const CHAT_LIST_QUERY_KEY = [...CHAT_QUERY_KEY, "list"] as const;
export const CHAT_UNREAD_QUERY_KEY = [...CHAT_QUERY_KEY, "unread"] as const;
export const CHAT_SETTINGS_QUERY_KEY = [...CHAT_QUERY_KEY, "settings"] as const;
export const CHAT_ASSIGNEES_QUERY_KEY = [...CHAT_QUERY_KEY, "assignees"] as const;
export const CHAT_STOCK_QUERY_KEY = [...CHAT_QUERY_KEY, "stock"] as const;
export const CHAT_PREVIOUS_QUERY_KEY = [...CHAT_QUERY_KEY, "previous"] as const;
export const conversationQueryKey = (id: string) => [...CHAT_QUERY_KEY, "thread", id] as const;

export const getConversations = async (params: ConversationListParams) =>
  (await apiClient.get<BeResponse<PaginatedData<ConversationSummary>>>("/chat/conversations", { params })).data;

export const getConversation = async (id: string) =>
  (await apiClient.get<BeResponse<ConversationThread>>(`/chat/conversations/${id}`)).data;

export const getPreviousConversations = async (id: string) =>
  (await apiClient.get<BeResponse<ConversationSummary[]>>(`/chat/conversations/${id}/previous`)).data;

export const addChatNote = async (id: string, body: string) =>
  (await apiClient.post<BeResponse<{ message: ChatMessage }>>(`/chat/conversations/${id}/notes`, { body })).data;

export const sendStaffMessage = async (id: string, payload: StaffMessagePayload) =>
  (
    await apiClient.post<BeResponse<{ conversation: ConversationSummary; message: ChatMessage }>>(
      `/chat/conversations/${id}/messages`,
      payload,
    )
  ).data;

export const searchChatStock = async (search: string) =>
  (await apiClient.get<BeResponse<ChatStockResult[]>>("/chat/stock", { params: { search } })).data;

export const updateConversation = async (id: string, payload: ConversationUpdate) =>
  (await apiClient.patch<BeResponse<ConversationThread>>(`/chat/conversations/${id}`, payload)).data;

export const markConversationRead = async (id: string) =>
  (await apiClient.post<BeResponse<{ ok: boolean }>>(`/chat/conversations/${id}/read`)).data;

export const getChatUnreadCount = async () =>
  (await apiClient.get<BeResponse<{ count: number }>>("/chat/unread-count")).data;

export const getChatAssignees = async () => (await apiClient.get<BeResponse<ChatAssignee[]>>("/chat/assignees")).data;

export const getChatSettings = async () => (await apiClient.get<BeResponse<ChatSettings>>("/chat/settings")).data;

export const updateChatSettings = async (payload: ChatSettingsPayload) =>
  (await apiClient.put<BeResponse<ChatSettings>>("/chat/settings", payload)).data;
