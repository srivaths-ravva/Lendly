"use client";

import { use, useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/supabase/auth-context";
import {
  getConversations,
  getMessages,
  sendMessage,
  subscribeToMessages,
} from "@/lib/supabase/database";
import { Avatar } from "@/components/ui/avatar";
import { cn, formatPrice } from "@/lib/utils";
import { ArrowLeft, Send, Loader2, RefreshCw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface DisplayMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
}

export default function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [newMessage, setNewMessage] = useState("");
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [otherUser, setOtherUser] = useState<{
    name: string;
    avatarUrl: string;
  } | null>(null);
  const [itemInfo, setItemInfo] = useState<{
    id: string;
    title: string;
    image: string;
    pricePerDay: number;
  } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchData = async () => {
    setLoading(true);
    setFetchError(false);
    try {
      if (!user) {
        setLoading(false);
        return;
      }

      const convs = await getConversations(user.id);
      const conv = convs?.find((c: Record<string, unknown>) => c.id === id);
      if (!conv) throw new Error("Conversation not found");

      const isP1 = (conv.participant_1 as string) === user.id;
      const other = isP1
        ? (conv.participant_2_profile as Record<string, unknown>)
        : (conv.participant_1_profile as Record<string, unknown>);
      const item = conv.item as Record<string, unknown>;

      setOtherUser({
        name: (other?.name as string) ?? "User",
        avatarUrl:
          (other?.avatar_url as string) ??
          "https://api.dicebear.com/9.x/avataaars/svg?seed=default",
      });

      if (item) {
        setItemInfo({
          id: item.id as string,
          title: item.title as string,
          image: ((item.images as string[]) ?? [])[0] ?? "",
          pricePerDay: item.price_per_day as number,
        });
      }

      const msgs = await getMessages(id);
      if (msgs) {
        setMessages(
          msgs.map((m: Record<string, unknown>) => ({
            id: m.id as string,
            senderId: m.sender_id as string,
            text: m.text as string,
            createdAt: m.created_at as string,
          }))
        );
      }
    } catch {
      setFetchError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user, authLoading]);

  useEffect(() => {
    if (!user) return;

    let subscription: { unsubscribe: () => void } | null = null;
    try {
      subscription = subscribeToMessages(
        id,
        (newMsg: Record<string, unknown>) => {
          const msg: DisplayMessage = {
            id: newMsg.id as string,
            senderId: newMsg.sender_id as string,
            text: newMsg.text as string,
            createdAt: newMsg.created_at as string,
          };
          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            // Replace optimistic message (msg-local-*) with real one when we receive our own insert
            if (msg.senderId === user.id && prev.length > 0) {
              const last = prev[prev.length - 1];
              if (last.id.startsWith("msg-local-") && last.senderId === user.id && last.text === msg.text) {
                return [...prev.slice(0, -1), msg];
              }
            }
            return [...prev, msg];
          });
        }
      );
    } catch {
      // DB not ready ,no realtime
    }

    return () => {
      subscription?.unsubscribe();
    };
  }, [id, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim() || !user) return;
    const text = newMessage.trim();
    setNewMessage("");

    // Optimistic local add
    const localMsg: DisplayMessage = {
      id: `msg-local-${Date.now()}`,
      senderId: user.id,
      text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, localMsg]);

    try {
      await sendMessage({
        conversation_id: id,
        sender_id: user.id,
        text,
      });
    } catch {
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  if (!otherUser) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-neutral-dark/40">
            {fetchError ? "Something went wrong loading this conversation." : "Conversation not found."}
          </p>
          {fetchError ? (
            <button
              onClick={fetchData}
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
            >
              <RefreshCw size={16} />
              Tap to retry
            </button>
          ) : (
            <Link
              href="/chat"
              className="mt-2 inline-block text-primary hover:underline text-sm"
            >
              Back to messages
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-130px)]">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-neutral-dark/8 px-4 py-3 bg-white">
        <button
          onClick={() => router.back()}
          className="text-neutral-dark/60 hover:text-neutral-dark transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <Avatar src={otherUser.avatarUrl} alt={otherUser.name} size="sm" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-neutral-dark text-sm">
            {otherUser.name}
          </p>
          {itemInfo && (
            <p className="text-xs text-neutral-dark/50 truncate">
              {itemInfo.title}
            </p>
          )}
        </div>
      </div>

      {/* Item reference card */}
      {itemInfo && (
        <Link
          href={`/item/${itemInfo.id}`}
          className="mx-4 mt-3 flex items-center gap-3 rounded-xl border border-neutral-dark/10 bg-white p-3 hover:border-primary/20 transition-colors"
        >
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-secondary/30">
            {itemInfo.image && (
              <Image
                src={itemInfo.image}
                alt={itemInfo.title}
                fill
                className="object-cover"
                sizes="48px"
              />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-neutral-dark truncate">
              {itemInfo.title}
            </p>
            <p className="text-xs text-primary font-semibold">
              {formatPrice(itemInfo.pricePerDay)}/day
            </p>
          </div>
        </Link>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-center text-sm text-neutral-dark/40 py-8">
            No messages yet. Say hello!
          </p>
        )}
        {messages.map((msg) => {
          const isMe = msg.senderId === user?.id;
          return (
            <div
              key={msg.id}
              className={cn("flex", isMe ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[75%] rounded-2xl px-4 py-2.5",
                  isMe
                    ? "bg-primary text-white rounded-br-md"
                    : "bg-neutral-dark/5 text-neutral-dark rounded-bl-md"
                )}
              >
                <p className="text-sm leading-relaxed">{msg.text}</p>
                <p
                  className={cn(
                    "text-[10px] mt-1",
                    isMe ? "text-white/60" : "text-neutral-dark/40"
                  )}
                >
                  {new Date(msg.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      <div className="border-t border-neutral-dark/8 bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Type a message..."
            className="flex-1 rounded-full border border-neutral-dark/15 bg-neutral-light px-4 py-2.5 text-sm text-neutral-dark placeholder:text-neutral-dark/40 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
          <button
            onClick={handleSend}
            disabled={!newMessage.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white disabled:opacity-40 hover:bg-primary-dark transition-colors"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
