import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Authenticate the caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authenticatedUserId = claimsData.claims.sub;

    const { user_id, user_email, user_name, violation_reason } = await req.json();

    if (!user_id || !violation_reason) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Enforce: user can only report themselves (triggered by content protection)
    if (user_id !== authenticatedUserId) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use service role for admin operations
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // 1. Log the security violation
    await supabase.from("security_violations").insert({
      user_id,
      user_email: user_email || "Unknown",
      user_name: user_name || "Unknown",
      violation_type: "security",
      violation_reason,
    });

    // 2. Block the user's profile
    await supabase
      .from("profiles")
      .update({
        is_blocked: true,
        block_reason: violation_reason,
        blocked_at: new Date().toISOString(),
      })
      .eq("user_id", user_id);

    // 3. Invalidate all active sessions for this user
    await supabase
      .from("active_sessions")
      .update({ is_valid: false })
      .eq("user_id", user_id);

    const timestamp = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

    // 4. Send notification to the blocked user
    await supabase.from("notifications").insert({
      user_id,
      title: "🚫 Account Blocked",
      message: `Your account has been blocked due to: ${violation_reason}. Contact support for assistance.`,
      type: "warning",
    });

    // 5. Get all admin user IDs and notify them
    const { data: adminRoles } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin");

    if (adminRoles && adminRoles.length > 0) {
      const notifications = adminRoles.map((admin) => ({
        user_id: admin.user_id,
        title: "🚨 Security Violation — User Blocked",
        message: `Student "${user_name}" (${user_email}) has been BLOCKED. Reason: ${violation_reason}. Time: ${timestamp}. Go to Security section to unblock.`,
        type: "security",
        link: "/admin",
      }));

      await supabase.from("notifications").insert(notifications);
    }

    return new Response(JSON.stringify({ success: true, blocked: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
