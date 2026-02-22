"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/supabase/auth-context";
import { getConversations } from "@/lib/supabase/database";
import { Avatar } from "@/components/ui/avatar";
import { MessageCircle, Loader2, RefreshCw } from "lucide-react";
import Link from "next/link";

interface ConversationDisplay {
  id: string;
  otherUserName: string;
  otherUserAvatar: string;
  itemTitle: string;
  updatedAt?: string;
}

export default function ChatListPage() {
  const { user, loading: authLoading } = useAuth();
  const [conversations, setConversations] = useState<ConversationDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  const fetchConversations = async () => {
    setLoading(true);
    setFetchError(false);
    try {
      if (!user) {
        setConversations([]);
        setLoading(false);
        return;
      }

      const data = await getConversations(user.id);
      const mapped: ConversationDisplay[] = (data ?? []).map(
        (conv: Record<string, unknown>) => {
          const isP1 = (conv.participant_1 as string) === user.id;
          const otherProfile = isP1
            ? (conv.participant_2_profile as Record<string, unknown>)
            : (conv.participant_1_profile as Record<string, unknown>);
          const item = conv.item as Record<string, unknown>;

          return {
            id: conv.id as string,
            otherUserName: (otherProfile?.name as string) ?? "User",
            otherUserAvatar:
              (otherProfile?.avatar_url as string) ??
              "https://api.dicebear.com/9.x/avataaars/svg?seed=default",
            itemTitle: (item?.title as string) ?? "Item",
            updatedAt: conv.updated_at as string,
          };
        }
      );
      setConversations(mapped);
    } catch {
      setFetchError(true);
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    fetchConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="px-4 py-4">
      <h1 className="text-2xl font-bold text-primary-dark font-heading mb-4">
        Messages
      </h1>

      {conversations.length > 0 ? (
        <div className="space-y-2">
          {conversations.map((conv) => (
            <Link
              key={conv.id}
              href={`/chat/${conv.id}`}
              className="flex items-center gap-3 rounded-xl border border-neutral-dark/8 bg-white p-4 hover:border-primary/20 transition-colors"
            >
              <Avatar
                src={conv.otherUserAvatar}
                alt={conv.otherUserName}
                size="md"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-neutral-dark truncate">
                    {conv.otherUserName}
                  </p>
                  {conv.updatedAt && (
                    <span className="text-xs text-neutral-dark/40 shrink-0">
                      {new Date(conv.updatedAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
                <p className="text-sm text-neutral-dark/50 truncate">
                  {conv.itemTitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : fetchError ? (
        <div className="flex flex-col items-center justify-center py-16">
          <p className="text-lg text-neutral-dark/40">
            Something went wrong loading messages.
          </p>
          <button
            onClick={fetchConversations}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
          >
            <RefreshCw size={16} />
            Tap to retry
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-neutral-dark/5 mb-4">
            <MessageCircle size={28} className="text-neutral-dark/30" />
          </div>
          <p className="text-neutral-dark/40">No conversations yet.</p>
          <p className="text-sm text-neutral-dark/30 mt-1">
            Start a chat by requesting to rent an item.
          </p>
        </div>
      )}
    </div>
  );
}
