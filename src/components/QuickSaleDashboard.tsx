"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import SalesForm from "@/components/SalesForm";
import { getSupabaseClient } from "@/lib/supabaseClient";
import type { UserRole } from "@/lib/database.types";

type Profile = {
  email: string;
  role: UserRole;
};

export default function QuickSaleDashboard() {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<UserRole>("user");

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("email, role")
      .eq("id", userId)
      .single();

    if (error) {
      setProfile(null);
      toast.error(`No se pudo cargar el perfil: ${error.message}`);
      return;
    }

    setProfile(data);
  };

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) {
        return;
      }

      setSession(data.session);
      setIsLoadingSession(false);

      if (data.session?.user.id) {
        void fetchProfile(data.session.user.id);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setProfile(null);

        if (nextSession?.user.id) {
          void fetchProfile(nextSession.user.id);
        }
      },
    );

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSigningIn(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim().toLowerCase(),
      password: loginPassword,
    });

    setIsSigningIn(false);

    if (error) {
      toast.error(`No se pudo iniciar sesión: ${error.message}`);
      return;
    }

    setLoginPassword("");
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  const handleCreateUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!session?.access_token) {
      toast.error("Inicia sesión nuevamente antes de crear usuarios.");
      return;
    }

    setIsCreatingUser(true);

    const response = await fetch("/api/users", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole,
      }),
    });

    const result = (await response.json()) as { error?: string };
    setIsCreatingUser(false);

    if (!response.ok) {
      toast.error(result.error ?? "No se pudo crear el usuario.");
      return;
    }

    toast.success("Usuario creado");
    setNewUserEmail("");
    setNewUserPassword("");
    setNewUserRole("user");
  };

  if (isLoadingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-card px-5 py-4 font-bold">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-300" />
          Loading
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-foreground">
        <form
          onSubmit={handleSignIn}
          className="w-full max-w-sm space-y-5 rounded-lg border border-white/15 bg-card p-6 shadow-xl shadow-black/30"
        >
          <div className="space-y-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-emerald-300 text-black">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-black tracking-tight">Quick Sale</h1>
            <p className="text-sm font-medium text-muted-foreground">
              Inicia sesión para registrar ventas.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="login-email"
              className="block text-sm font-black uppercase tracking-wide text-white"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={loginEmail}
              onChange={(event) => setLoginEmail(event.target.value)}
              className="h-14 w-full rounded-md border-2 border-white/20 bg-background px-4 text-lg font-bold text-white outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-300/20"
              autoComplete="email"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="login-password"
              className="block text-sm font-black uppercase tracking-wide text-white"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={loginPassword}
              onChange={(event) => setLoginPassword(event.target.value)}
              className="h-14 w-full rounded-md border-2 border-white/20 bg-background px-4 text-lg font-bold text-white outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-300/20"
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            disabled={isSigningIn}
            className="flex min-h-14 w-full items-center justify-center gap-3 rounded-lg bg-white px-5 text-lg font-black text-black transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSigningIn ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Signing in
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-[calc(100vw-32px)] max-w-xl items-center justify-between gap-3 pt-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            {profile?.role ?? "user"}
          </div>
          <p className="truncate text-sm font-medium text-muted-foreground">
            {profile?.email ?? session.user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/15 bg-card text-white transition hover:bg-muted active:scale-95"
          aria-label="Cerrar sesión"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>

      {profile?.role === "superuser" ? (
        <section className="mx-auto mt-5 w-[calc(100vw-32px)] max-w-xl rounded-lg border border-white/15 bg-card p-5 shadow-xl shadow-black/30">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-emerald-300 text-black">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">Add User</h2>
              <p className="text-sm font-medium text-muted-foreground">
                Solo visible para superusers.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateUser} className="grid gap-3 sm:grid-cols-2">
            <input
              type="email"
              required
              placeholder="email@restaurant.com"
              value={newUserEmail}
              onChange={(event) => setNewUserEmail(event.target.value)}
              className="h-12 rounded-md border-2 border-white/20 bg-background px-3 font-bold text-white outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-300/20 sm:col-span-2"
              autoComplete="off"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Temporary password"
              value={newUserPassword}
              onChange={(event) => setNewUserPassword(event.target.value)}
              className="h-12 rounded-md border-2 border-white/20 bg-background px-3 font-bold text-white outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-300/20"
              autoComplete="new-password"
            />
            <select
              value={newUserRole}
              onChange={(event) => setNewUserRole(event.target.value as UserRole)}
              className="h-12 rounded-md border-2 border-white/20 bg-background px-3 font-bold text-white outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-300/20"
            >
              <option value="user">User</option>
              <option value="superuser">Superuser</option>
            </select>
            <button
              type="submit"
              disabled={isCreatingUser}
              className="flex min-h-12 items-center justify-center gap-2 rounded-md bg-emerald-300 px-4 font-black text-black transition active:scale-[0.99] disabled:opacity-70 sm:col-span-2"
            >
              {isCreatingUser ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Creating
                </>
              ) : (
                "Create User"
              )}
            </button>
          </form>
        </section>
      ) : null}

      <SalesForm />
    </main>
  );
}
