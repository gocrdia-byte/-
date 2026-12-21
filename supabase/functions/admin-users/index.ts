import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
const H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const out = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...H, "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: H });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") || "").replace("Bearer ", ""));
  const { data: me } = await db.from("profiles").select("*").eq("id", user?.id ?? "00000000-0000-0000-0000-000000000000").maybeSingle();
  if (me?.role !== "admin" || me?.status !== "approved") return out({ error: "Лише для адміністратора" }, 403);
  const { action, id, password } = await req.json();
  if (id === me.id && action === "delete") return out({ error: "Не можна видалити себе" }, 400);
  const r = action === "delete" ? await db.auth.admin.deleteUser(id)
    : action === "password" && password?.length >= 8 ? await db.auth.admin.updateUserById(id, { password })
    : { error: { message: "Пароль має містити щонайменше 8 символів" } };
  if (r.error) return out({ error: r.error.message }, 400);
  await db.from("audit_log").insert({ user_id: me.id, user_email: me.email, action: action.toUpperCase(), entity: "user", new: { id } });
  return out({ ok: true });
});
