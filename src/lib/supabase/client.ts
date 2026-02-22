import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    // Return a dummy client that throws on use — pages will catch and show empty state
    return new Proxy({} as ReturnType<typeof createBrowserClient>, {
      get(_, prop) {
        if (prop === "auth") {
          return {
            getSession: async () => ({ data: { session: null }, error: null }),
            onAuthStateChange: () => ({
              data: { subscription: { unsubscribe: () => {} } },
            }),
            signUp: async () => ({ error: { message: "Supabase not configured" } }),
            signInWithPassword: async () => ({
              error: { message: "Supabase not configured" },
            }),
            signInWithOAuth: async () => ({
              error: { message: "Supabase not configured" },
            }),
            signOut: async () => ({}),
            exchangeCodeForSession: async () => ({
              error: { message: "Supabase not configured" },
            }),
          };
        }
        if (prop === "from") {
          return () => ({
            select: () => ({
              eq: () => ({
                single: async () => ({ data: null, error: { message: "Not configured" } }),
                maybeSingle: async () => ({ data: null, error: null }),
                order: () => ({ data: [], error: null }),
              }),
              or: () => ({
                order: () => ({ data: [], error: null }),
              }),
            }),
            insert: () => ({
              select: () => ({
                single: async () => ({ data: null, error: { message: "Not configured" } }),
              }),
            }),
            update: () => ({
              eq: () => ({
                select: () => ({
                  single: async () => ({ data: null, error: { message: "Not configured" } }),
                }),
              }),
            }),
            delete: () => ({
              eq: async () => ({ error: { message: "Not configured" } }),
            }),
          });
        }
        if (prop === "rpc") {
          return async () => ({ data: null, error: { message: "Not configured" } });
        }
        if (prop === "storage") {
          return {
            from: () => ({
              upload: async () => ({ error: { message: "Not configured" } }),
              getPublicUrl: () => ({ data: { publicUrl: "" } }),
            }),
          };
        }
        if (prop === "channel") {
          return () => ({
            on: () => ({
              subscribe: () => ({ unsubscribe: () => {} }),
            }),
          });
        }
        return undefined;
      },
    });
  }

  // createBrowserClient from @supabase/ssr already handles its own
  // deduplication internally using cookies — no need for a manual singleton.
  return createBrowserClient(url, key, {
    global: {
      fetch: (input, init) => {
        // Attach an AbortController with a 15-second timeout to every request.
        // This ensures hung connections are actually cancelled and freed,
        // preventing browser connection-pool exhaustion (6 connections per host).
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15_000);
        return fetch(input, {
          ...init,
          signal: controller.signal,
        }).finally(() => clearTimeout(timeout));
      },
    },
  });
}
