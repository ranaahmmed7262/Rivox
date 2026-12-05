import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Sign in is required." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json({ error: "Push notification backend is not configured." }, 503);
  }

  try {
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "Your session is invalid." }, 401);

    const body = await req.json().catch(() => ({}));
    const callId = typeof body.callId === "string" ? body.callId : "";
    if (!callId || callId.length > 64) return json({ error: "A valid call ID is required." }, 400);

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: call, error: callError } = await admin.from("call_sessions")
      .select("id,caller_id,callee_id,call_type,status,created_at")
      .eq("id", callId).maybeSingle();

    if (callError || !call) return json({ error: "Call not found." }, 404);
    if (call.caller_id !== authData.user.id) return json({ error: "Only the caller can notify the callee." }, 403);
    if (call.status !== "ringing") return json({ error: "This call is no longer ringing." }, 409);

    // Do not send stale call notifications if the call was already ringing for too long.
    if (Date.now() - new Date(call.created_at).getTime() > 60_000) {
      return json({ sent: 0, reason: "Call invitation expired." });
    }

    const [{ data: caller }, { data: devices, error: deviceError }] = await Promise.all([
      admin.from("profiles").select("display_name").eq("id", call.caller_id).maybeSingle(),
      admin.from("device_push_tokens").select("expo_push_token").eq("user_id", call.callee_id),
    ]);
    if (deviceError) throw deviceError;
    const tokens = [...new Set((devices || []).map(item => item.expo_push_token)
      .filter(token => typeof token === "string" && token.startsWith("ExponentPushToken[")))];
    if (!tokens.length) return json({ sent: 0, reason: "Recipient has no registered push device." });

    const title = call.call_type === "video" ? "Incoming video call" : "Incoming voice call";
    const sender = caller?.display_name?.trim() || "A RIVOX user";
    const messages = tokens.map(to => ({
      to,
      title,
      body: sender + " is calling you on RIVOX.",
      sound: "default",
      priority: "high",
      channelId: "incoming-calls",
      ttl: 45,
      data: { type: "incoming_call", callId: call.id, callType: call.call_type },
    }));

    const pushResponse = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Accept": "application/json", "Accept-Encoding": "gzip, deflate", "Content-Type": "application/json" },
      body: JSON.stringify(messages),
    });
    const result = await pushResponse.json().catch(() => ({}));
    if (!pushResponse.ok) {
      console.error("Expo push gateway rejected request", pushResponse.status, result);
      return json({ error: "Push gateway request failed." }, 502);
    }

    return json({ sent: messages.length, result });
  } catch (error) {
    console.error("send-call-notification error", error);
    return json({ error: "Unable to send the incoming call notification." }, 500);
  }
});
