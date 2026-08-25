// ============================================================================
// admin-manage-user
//
// Creates new officer accounts and resets passwords using the Supabase
// service-role key. This MUST run server-side (as an Edge Function) — the
// service-role key must never be shipped to the browser.
//
// Deploy with:
//   supabase functions deploy admin-manage-user
//
// The function verifies the CALLER is a signed-in, active admin (by reading
// their JWT and checking profiles.role) before doing anything privileged.
// ============================================================================
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const callerToken = authHeader.replace("Bearer ", "");
    if (!callerToken) return json({ error: "Missing Authorization header." }, 401);

    // Client scoped to the caller's own JWT — used only to verify identity/role.
    const callerClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user: caller },
    } = await callerClient.auth.getUser(callerToken);
    if (!caller) return json({ error: "Invalid session." }, 401);

    const { data: callerProfile } = await callerClient
      .from("profiles")
      .select("role, active")
      .eq("id", caller.id)
      .single();

    if (!callerProfile || callerProfile.role !== "admin" || !callerProfile.active) {
      return json({ error: "Only active admins can manage users." }, 403);
    }

    // Admin client — full service-role privileges, only used after the check above.
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    const body = await req.json();
    const action = body.action as "create" | "resetPassword";

    if (action === "create") {
      const { email, password, name, role, divisions } = body;
      if (!email || !password || !name) {
        return json({ error: "email, password and name are required." }, 400);
      }
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          name,
          role: role || "user",
          divisions: Array.isArray(divisions) ? divisions : [],
        },
      });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, id: data.user?.id });
    }

    if (action === "resetPassword") {
      const { userId, password } = body;
      if (!userId || !password) {
        return json({ error: "userId and password are required." }, 400);
      }
      const { error } = await admin.auth.admin.updateUserById(userId, { password });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unexpected error." }, 500);
  }
});
