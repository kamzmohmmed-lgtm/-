import { supabase } from "./db"

function persistLocalSession(user, profileMeta = null) {
  try {
    if (!user) {
      localStorage.removeItem("khidmati_user");
      localStorage.removeItem("khidmati_session");
      localStorage.removeItem("khidmati_profile");
      window.dispatchEvent(new Event("khidmati-auth-change"));
      return;
    }
    localStorage.setItem("khidmati_user", JSON.stringify(user));
    localStorage.setItem("khidmati_session", JSON.stringify({ user, profile: profileMeta || null, updatedAt: Date.now() }));
    const freshProfile = {
      id: user.id || null,
      name: profileMeta?.name || user.user_metadata?.name || user.displayName || user.name || "",
      email: profileMeta?.email || user.email || "",
      phone: profileMeta?.phone || user.phone || "",
      avatar: profileMeta?.avatar || user.user_metadata?.avatar || "",
    };
    localStorage.setItem("khidmati_profile", JSON.stringify(freshProfile));
    window.dispatchEvent(new Event("khidmati-auth-change"));
  } catch {}
}

function normalizePhone(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D/g, "")
  if (!digits) return ""
  if (digits.startsWith("00")) return "+" + digits.slice(2)
  if (digits.startsWith("967")) return "+" + digits
  if (digits.startsWith("0") && digits.length >= 9) return "+967" + digits.slice(1)
  if (digits.length >= 7 && digits.length <= 9) return "+967" + digits
  return "+" + digits
}

function getWaServerBaseUrl() {
  const envUrl = import.meta.env?.VITE_WA_SERVER_URL
  if (envUrl && String(envUrl).trim()) {
    return String(envUrl).trim().replace(/\/+$/, "")
  }
  const host = window.location.hostname || "localhost"
  if (host === "localhost" || host === "127.0.0.1") {
    return "http://localhost:3001"
  }
  return ""
}

async function postWaEndpoint(endpointPath, payload) {
  const base = getWaServerBaseUrl()
  const cleanPath = endpointPath.startsWith("/") ? endpointPath : `/${endpointPath}`
  const targetUrl = base ? `${base}${cleanPath}` : cleanPath
  const res = await fetch(targetUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "تعذّر الاتصال بسيرفر الواتساب")
  }
  return data
}

export const auth = {
  normalizePhone,

  getCurrentUser() {
    try {
      const rawUser = localStorage.getItem("khidmati_user");
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        if (parsed && typeof parsed === "object") return parsed;
      }
      const rawSession = localStorage.getItem("khidmati_session");
      if (rawSession) {
        const sess = JSON.parse(rawSession);
        if (sess?.user) return sess.user;
      }
    } catch {}
    return null;
  },

  isAppOwner(user) {
    const target = user || this.getCurrentUser();
    if (!target) return false;
    const envOwners = String(import.meta.env?.VITE_APP_OWNER_PHONES || import.meta.env?.VITE_OWNER_PHONES || "")
      .split(",")
      .map((s) => s.replace(/\D/g, ""))
      .filter(Boolean);
    const userDigits = String(target.phone || "").replace(/\D/g, "");
    if (userDigits && envOwners.includes(userDigits)) return true;
    return Boolean(target.isOwner || target.role === "owner" || target.role === "admin");
  },

  getSession() {
    try {
      const raw = localStorage.getItem("khidmati_session");
      if (raw) return JSON.parse(raw);
    } catch {}
    const u = this.getCurrentUser();
    return u ? { user: u } : null;
  },

  onAuthChange(callback) {
    return this.onAuthStateChange(callback);
  },

  onAuthStateChange(callback) {
    if (typeof callback !== "function") return () => {};
    const handler = () => {
      try {
        callback(this.getCurrentUser());
      } catch {}
    };
    window.addEventListener("khidmati-auth-change", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("khidmati-auth-change", handler);
      window.removeEventListener("storage", handler);
    };
  },

  async sendWhatsAppCode(rawPhone, { mode = "login", name = "" } = {}) {
    const phone = normalizePhone(rawPhone)
    const cleanDigits = phone.replace(/\D/g, "")
    if (!cleanDigits || cleanDigits.length < 9) {
      throw new Error("يرجى إدخال رقم هاتف صحيح (مثال: 771234567)")
    }

    const data = await postWaEndpoint("/otp/send", {
      phone,
      mode: mode === "register" ? "register" : "login",
      name: String(name || "").trim(),
    })

    return {
      phone: data.phone || phone,
      cleanDigits,
      expiresInSeconds: data.expiresInSeconds || 300,
      sentAutomatically: true,
    }
  },

  async signInWithPhone({ phone: rawPhone, code = "", name = "", mode = "login" } = {}) {
    const phone = normalizePhone(rawPhone)
    const cleanDigits = phone.replace(/\D/g, "")
    if (!cleanDigits || cleanDigits.length < 9) {
      throw new Error("يرجى إدخال رقم هاتف صحيح")
    }

    const cleanMode = mode === "register" ? "register" : "login"
    const data = await postWaEndpoint("/otp/verify", {
      phone,
      code: String(code || "").trim(),
      mode: cleanMode,
      name: String(name || "").trim(),
    })

    if (!data.user) {
      throw new Error("لم يتم استلام بيانات المستخدم من الخادم")
    }

    const user = data.user
    persistLocalSession(user, { name: user.displayName || user.name, phone: user.phone })
    return { user, isReturning: cleanMode === "login" }
  },

  async signUp({ email, password, name, ...meta } = {}) {
    const cleanEmail = String(email || "").trim().toLowerCase()
    const cleanName = (name || "").trim() || "مستخدم"
    if (!cleanEmail || !password) {
      throw new Error("يرجى إدخال البريد الإلكتروني وكلمة المرور")
    }
    if (supabase?.auth?.signUp) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { name: cleanName, ...meta } },
      })
      if (error) {
        const msg = String(error.message || "").toLowerCase()
        if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
          throw new Error("هذا البريد الإلكتروني مسجل مسبقاً، يرجى اختيار «لديك حساب» لتسجيل الدخول")
        }
        throw error
      }
      const identities = data?.user?.identities
      if (!data?.user || (Array.isArray(identities) && identities.length === 0)) {
        throw new Error("هذا البريد الإلكتروني مسجل مسبقاً، يرجى اختيار «لديك حساب» لتسجيل الدخول")
      }
      persistLocalSession(data.user, { name: cleanName, email: cleanEmail, ...meta })
      return { user: data.user }
    }
    throw new Error("خدمة التسجيل بالبريد الإلكتروني غير متاحة حالياً")
  },

  async signIn({ email, password } = {}) {
    const cleanEmail = String(email || "").trim().toLowerCase()
    if (!cleanEmail || !password) {
      throw new Error("يرجى إدخال البريد الإلكتروني وكلمة المرور")
    }
    if (supabase?.auth?.signInWithPassword) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
      if (error) throw error
      if (data?.user) {
        const displayName = data.user.user_metadata?.name || cleanEmail
        persistLocalSession(data.user, { name: displayName, email: cleanEmail })
        return { user: data.user }
      }
    }
    throw new Error("تعذر تسجيل الدخول، تحقق من البريد الإلكتروني وكلمة المرور")
  },

  async signOut() {
    try {
      if (supabase?.auth?.signOut) {
        await supabase.auth.signOut()
      }
    } catch {}
    persistLocalSession(null)
  },
}
