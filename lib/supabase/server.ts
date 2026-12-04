
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export async function createClient() {
  const { url, key } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  const timedFetch: typeof fetch = async (input, init) => {
    const requestUrl =
      input instanceof Request ? input.url : String(input);

    const isRestRequest = requestUrl.includes("/rest/v1/");
    const started = Date.now();

    try {
      const response = await fetch(input, init);

      if (isRestRequest) {
        console.info(
          `[PERF] Supabase HTTP headers: ${Date.now() - started} ms | ${response.status} | ${new URL(requestUrl).pathname}`
        );

        const clonedResponse = response.clone();

        void clonedResponse.arrayBuffer().then(() => {
          console.info(
            `[PERF] Supabase HTTP complete: ${Date.now() - started} ms | ${response.status} | ${new URL(requestUrl).pathname}`
          );
        }).catch(() => {});
      }

      return response;
    } catch (error) {
      if (isRestRequest) {
        console.error(
          `[PERF] Supabase HTTP error: ${Date.now() - started} ms`,
          error
        );
      }

      throw error;
    }
  };

  return createServerClient(url, key, {
    global: {
      fetch: timedFetch,
    },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Session refresh cookies are also written by proxy.ts.
        }
      },
    },
  });
}
