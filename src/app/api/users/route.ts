import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdminClient } from "@/lib/supabaseAdmin";
import type { Database, UserRole } from "@/lib/database.types";

type CreateUserBody = {
  email?: string;
  password?: string;
  role?: UserRole;
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return jsonError("Missing authorization token.", 401);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonError("Missing Supabase public environment variables.", 500);
  }

  const userClient = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });

  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser();

  if (userError || !user) {
    return jsonError("Invalid session.", 401);
  }

  const { data: callerProfile, error: profileError } = await userClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || callerProfile?.role !== "superuser") {
    return jsonError("Only superusers can add users.", 403);
  }

  const body = (await request.json()) as CreateUserBody;
  const email = body.email?.trim().toLowerCase();
  const password = body.password ?? "";
  const role = body.role === "superuser" ? "superuser" : "user";

  if (!email) {
    return jsonError("Email is required.", 400);
  }

  if (password.length < 8) {
    return jsonError("Password must be at least 8 characters.", 400);
  }

  const adminClient = getSupabaseAdminClient();
  const { data: createdUser, error: createError } =
    await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: {
        role,
      },
    });

  if (createError || !createdUser.user) {
    return jsonError(createError?.message ?? "Could not create user.", 400);
  }

  const { error: profileUpsertError } = await adminClient
    .from("profiles")
    .upsert({
      id: createdUser.user.id,
      email,
      role,
    });

  if (profileUpsertError) {
    return jsonError(profileUpsertError.message, 500);
  }

  return NextResponse.json({
    user: {
      id: createdUser.user.id,
      email,
      role,
    },
  });
}
