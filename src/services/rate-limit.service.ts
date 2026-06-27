import { getSupabaseAdmin } from "@/lib/supabase/admin";

interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

export async function checkRateLimit(
  ipHash: string,
  action: string,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number }> {
  const supabase = getSupabaseAdmin();
  const windowStart = new Date(
    Math.floor(Date.now() / config.windowMs) * config.windowMs
  ).toISOString();

  const { data: existing, error: fetchError } = await supabase
    .from("rate_limits")
    .select("*")
    .eq("ip_hash", ipHash)
    .eq("action", action)
    .eq("window_start", windowStart)
    .maybeSingle();

  if (fetchError) throw new Error(fetchError.message);

  if (!existing) {
    const { error: insertError } = await supabase.from("rate_limits").insert({
      ip_hash: ipHash,
      action,
      window_start: windowStart,
      count: 1,
    });

    if (insertError) throw new Error(insertError.message);
    return { allowed: true, remaining: config.limit - 1 };
  }

  if (existing.count >= config.limit) {
    return { allowed: false, remaining: 0 };
  }

  const { error: updateError } = await supabase
    .from("rate_limits")
    .update({ count: existing.count + 1 })
    .eq("id", existing.id);

  if (updateError) throw new Error(updateError.message);

  return { allowed: true, remaining: config.limit - existing.count - 1 };
}

export async function cleanupOldRateLimits(): Promise<void> {
  const supabase = getSupabaseAdmin();
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  await supabase.from("rate_limits").delete().lt("window_start", cutoff);
}
