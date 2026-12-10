import { supabase } from "./lib/supabase";
export async function signInWithEmailPassword(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });
  if (error) {
    return { user: null, error: error.message || "تعذر تسجيل الدخول" };
  }
  return { user: data.user, session: data.session, error: null };
}

export async function signUpWithEmailPassword(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
  });

  if (error) {
    const msg = (error.message || "").toLowerCase();
    if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
      return { user: null, error: "هذا البريد مسجل مسبقاً، يرجى تسجيل الدخول." };
    }
    return { user: null, error: error.message || "تعذر إنشاء الحساب" };
  }

  const identities = data?.user?.identities;
  if (Array.isArray(identities) && identities.length === 0) {
    return { user: null, error: "هذا البريد مسجل مسبقاً، يرجى تسجيل الدخول." };
  }

  return {
    user: data.user,
    session: data.session,
    requiresConfirmation: !data.session,
    error: null,
  };
}

