
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { AuthContext, Profile } from "@/lib/types";

export const getAuthContext = cache(async (): Promise<AuthContext> => {
  const totalStarted = Date.now();

  if (!isSupabaseConfigured()) {
    return { user: null, profile: null };
  }

  const supabase = await createClient();

  const authStarted = Date.now();
  const { data: userResult, error: authError } =
    await supabase.auth.getUser();

  console.info(
    `[PERF] getAuthContext getUser: ${Date.now() - authStarted} ms`
  );

  if (authError) {
    console.error("[AUTH] getUser error:", authError.message);
  }

  const user = userResult.user;

  if (!user) {
    console.info(
      `[PERF] getAuthContext TOTAL: ${Date.now() - totalStarted} ms`
    );
    return { user: null, profile: null };
  }

  const profileStarted = Date.now();

  const { data, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  console.info(
    `[PERF] getAuthContext profile: ${Date.now() - profileStarted} ms`
  );

  if (profileError) {
    console.error("[AUTH] profile error:", profileError.message);
  }

  console.info(
    `[PERF] getAuthContext TOTAL: ${Date.now() - totalStarted} ms`
  );

  return {
    user: { id: user.id, email: user.email ?? undefined },
    profile: (data as Profile | null) ?? null,
  };
});
