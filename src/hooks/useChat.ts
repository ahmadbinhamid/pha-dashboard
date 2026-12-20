import { useCallback, useEffect, useRef, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/context";
import { useAppSocket } from "@/context/socket";
import { useMyAccess } from "@/hooks/useMyAccess";
import { NOTIFICATIONS_QUERY_KEY } from "@/hooks/useNotifications";
import { usePageVisible } from "@/hooks/usePageVisible";
import { PERMISSIONS } from "@/config/permissions";
import { CHAT_EVENT } from "@/config/chat";
import {
  CHAT_ASSIGNEES_QUERY_KEY,
  CHAT_LIST_QUERY_KEY,
  CHAT_PREVIOUS_QUERY_KEY,
  CHAT_QUERY_KEY,
  CHAT_SETTINGS_QUERY_KEY,
  CHAT_STOCK_QUERY_KEY,
  CHAT_UNREAD_QUERY_KEY,
  addChatNote,
  conversationQueryKey,
  getChatAssignees,
  getChatSettings,
  getChatUnreadCount,
  getConversation,
  getConversations,
  getPreviousConversations,
  markConversationRead,
  searchChatStock,
  sendStaffMessage,
  updateChatSettings,
  updateConversation,
} from "@/lib/api/chat";
import type { BeResponse } from "@/lib/api/base";
import type {
  ChatMessage,
  ChatSettingsPayload,
  ChatTypingEvent,
  ConversationListParams,
  ConversationSummary,
  ConversationThread,
  ConversationUpdate,
  StaffMessagePayload,
} from "@/types/chat";

// Socket push is primary; these refetches only cover a dropped socket.
const FALLBACK_REFETCH_MS = 60_000;
// A visitor's "typing" flag expires if their "stopped" event never arrives.
const TYPING_TTL_MS = 6_000;
// Staff typing pings at most this often while keys are pressed.
const TYPING_THROTTLE_MS = 2_000;

type ThreadCache = BeResponse<ConversationThread> | undefined;

export function useConversations(params: ConversationListParams) {
  return useQuery({
    queryKey: [...CHAT_LIST_QUERY_KEY, params],
    queryFn: () => getConversations(params),
    placeholderData: keepPreviousData,
    refetchInterval: FALLBACK_REFETCH_MS,
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: conversationQueryKey(id ?? ""),
    queryFn: () => getConversation(id!),
    enabled: Boolean(id),
  });
}

/** The same customer's other chats; needs an email or phone to match on. */
export function usePreviousConversations({ _id, customer }: ConversationSummary) {
  const { data } = useQuery({
    queryKey: [...CHAT_PREVIOUS_QUERY_KEY, _id, customer.email, customer.phone],
    queryFn: () => getPreviousConversations(_id),
    enabled: Boolean(customer.email || customer.phone),
  });
  return data?.data ?? [];
}

/** Threads with unread customer lines; drives the nav badge. */
export function useChatUnreadCount() {
  const { can } = useMyAccess();
  const { data } = useQuery({
    queryKey: CHAT_UNREAD_QUERY_KEY,
    queryFn: getChatUnreadCount,
    enabled: can(PERMISSIONS.messages.view),
    refetchInterval: FALLBACK_REFETCH_MS,
  });
  return data?.data?.count ?? 0;
}

export function useChatAssignees() {
  const { data } = useQuery({ queryKey: CHAT_ASSIGNEES_QUERY_KEY, queryFn: getChatAssignees, staleTime: 60_000 });
  return data?.data ?? [];
}

export function useChatSettings() {
  const { data, isLoading } = useQuery({ queryKey: CHAT_SETTINGS_QUERY_KEY, queryFn: getChatSettings });
  return { settings: data?.data ?? null, isLoading };
}

export function useChatSettingsSave(onSaved?: () => void) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (payload: ChatSettingsPayload) => updateChatSettings(payload),
    onSuccess: (res) => {
      queryClient.setQueryData(CHAT_SETTINGS_QUERY_KEY, res);
      toast({ title: "Chat settings saved", tone: "success" });
      onSaved?.();
    },
    onError: (err: Error) => toast({ title: "Couldn't save", description: err.message, tone: "danger" }),
  });
}

/** Adds a line to a cached thread unless the socket already delivered it. */
function withMessage(cache: ThreadCache, message: ChatMessage): ThreadCache {
  if (!cache?.data || cache.data.messages.some((m) => m._id === message._id)) return cache;
  return { ...cache, data: { ...cache.data, messages: [...cache.data.messages, message] } };
}

function withSummary(cache: ThreadCache, conversation: ConversationSummary): ThreadCache {
  if (!cache?.data) return cache;
  return { ...cache, data: { ...cache.data, conversation } };
}

export function useSendStaffMessage(conversationId: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (payload: StaffMessagePayload) => sendStaffMessage(conversationId, payload),
    onSuccess: (res) => {
      queryClient.setQueryData<ThreadCache>(conversationQueryKey(conversationId), (c) =>
        withSummary(withMessage(c, res.data.message), res.data.conversation),
      );
      void queryClient.invalidateQueries({ queryKey: CHAT_LIST_QUERY_KEY });
    },
    onError: (err: Error) => toast({ title: "Message not sent", description: err.message, tone: "danger" }),
  });
}

/** An internal note: the team sees it in the thread, the customer never. */
export function useAddChatNote(conversationId: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (body: string) => addChatNote(conversationId, body),
    onSuccess: (res) =>
      queryClient.setQueryData<ThreadCache>(conversationQueryKey(conversationId), (c) => withMessage(c, res.data.message)),
    onError: (err: Error) => toast({ title: "Note not saved", description: err.message, tone: "danger" }),
  });
}

/** Stock for the "Add Link Stock" picker; idle until something is typed. */
export function useChatStockSearch(search: string) {
  const { data, isFetching } = useQuery({
    queryKey: [...CHAT_STOCK_QUERY_KEY, search],
    queryFn: () => searchChatStock(search),
    enabled: Boolean(search),
    placeholderData: keepPreviousData,
  });
  return { results: search ? (data?.data ?? []) : [], isFetching };
}

export function useUpdateConversation(conversationId: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (payload: ConversationUpdate) => updateConversation(conversationId, payload),
    onSuccess: (res) => {
      queryClient.setQueryData(conversationQueryKey(conversationId), res);
      void queryClient.invalidateQueries({ queryKey: CHAT_LIST_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: CHAT_UNREAD_QUERY_KEY });
    },
    onError: (err: Error) => toast({ title: "Couldn't update the chat", description: err.message, tone: "danger" }),
  });
}

/** Clears a thread's unread count when it's open and something new arrives. */
export function useMarkConversationRead(conversationId: string | null, unread: number) {
  const queryClient = useQueryClient();
  // A background tab hasn't been read, so its alerts must stay.
  const visible = usePageVisible();
  useEffect(() => {
    if (!conversationId || unread <= 0 || !visible) return;
    void markConversationRead(conversationId).then(() => {
      void queryClient.invalidateQueries({ queryKey: CHAT_UNREAD_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: CHAT_LIST_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    });
  }, [conversationId, unread, visible, queryClient]);
}

/** Joins this store's inbox room and folds live chat events into the cache. */
export function useChatRealtime() {
  const socket = useAppSocket();
  const { tenantId, can } = useMyAccess();
  const queryClient = useQueryClient();
  const allowed = can(PERMISSIONS.messages.view);

  useEffect(() => {
    if (!socket || !tenantId || !allowed) return;
    const subscribe = () => socket.emit(CHAT_EVENT.SUBSCRIBE, { tenantId });
    const onMessage = (message: ChatMessage) =>
      queryClient.setQueryData<ThreadCache>(conversationQueryKey(message.conversation_id), (c) => withMessage(c, message));
    const onConversation = (summary: ConversationSummary) => {
      queryClient.setQueryData<ThreadCache>(conversationQueryKey(summary._id), (c) => withSummary(c, summary));
      // Open but refused until now: this chat has just been handed to us.
      if (queryClient.getQueryState(conversationQueryKey(summary._id))?.status === "error") {
        void queryClient.resetQueries({ queryKey: conversationQueryKey(summary._id) });
      }
      void queryClient.invalidateQueries({ queryKey: CHAT_LIST_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: CHAT_UNREAD_QUERY_KEY });
    };
    // Reset, not refetch: a chat handed to someone else must leave the screen.
    const onMoved = ({ conversation_id: id }: { conversation_id: string }) => {
      void queryClient.resetQueries({ queryKey: conversationQueryKey(id) });
      void queryClient.invalidateQueries({ queryKey: CHAT_LIST_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: CHAT_UNREAD_QUERY_KEY });
    };
    // Rooms are per connection, so every reconnect must rejoin.
    if (socket.connected) subscribe();
    socket.on("connect", subscribe);
    socket.on(CHAT_EVENT.MESSAGE, onMessage);
    socket.on(CHAT_EVENT.CONVERSATION, onConversation);
    socket.on(CHAT_EVENT.MOVED, onMoved);
    return () => {
      socket.off("connect", subscribe);
      socket.off(CHAT_EVENT.MESSAGE, onMessage);
      socket.off(CHAT_EVENT.CONVERSATION, onConversation);
      socket.off(CHAT_EVENT.MOVED, onMoved);
    };
  }, [socket, tenantId, allowed, queryClient]);

  // After a reconnect, anything missed while offline comes from a refetch.
  useEffect(() => {
    if (!socket) return;
    const refresh = () => void queryClient.invalidateQueries({ queryKey: CHAT_QUERY_KEY });
    socket.io.on("reconnect", refresh);
    return () => {
      socket.io.off("reconnect", refresh);
    };
  }, [socket, queryClient]);
}

/** Whether the customer is typing here, plus a throttled staff pinger. */
export function useConversationTyping(conversationId: string | null) {
  const socket = useAppSocket();
  const [visitorTyping, setVisitorTyping] = useState(false);
  const lastPing = useRef(0);

  useEffect(() => {
    setVisitorTyping(false);
    if (!socket || !conversationId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onTyping = (e: ChatTypingEvent) => {
      if (e.conversation_id !== conversationId || e.sender !== "visitor") return;
      setVisitorTyping(e.typing);
      clearTimeout(timer);
      if (e.typing) timer = setTimeout(() => setVisitorTyping(false), TYPING_TTL_MS);
    };
    const onMessage = (m: ChatMessage) => {
      if (m.conversation_id === conversationId && m.sender === "visitor") setVisitorTyping(false);
    };
    socket.on(CHAT_EVENT.TYPING, onTyping);
    socket.on(CHAT_EVENT.MESSAGE, onMessage);
    return () => {
      clearTimeout(timer);
      socket.off(CHAT_EVENT.TYPING, onTyping);
      socket.off(CHAT_EVENT.MESSAGE, onMessage);
    };
  }, [socket, conversationId]);

  const setTyping = useCallback(
    (typing: boolean) => {
      if (!socket || !conversationId) return;
      const now = Date.now();
      if (typing && now - lastPing.current < TYPING_THROTTLE_MS) return;
      lastPing.current = typing ? now : 0;
      socket.emit(CHAT_EVENT.TYPING, { conversation_id: conversationId, typing });
    },
    [socket, conversationId],
  );

  return { visitorTyping, setTyping };
}
