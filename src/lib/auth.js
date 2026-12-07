import { supabase } from "./db"

function persistLocalSession(user, profileMeta = null) {
  try {
    if (!user) {
      localStorage.removeItem("khidmati_user");
      localStorage.removeItem("khidmati_session");
      window.dispatchEvent(new Event("khidmati-auth-change"));
      return;
    }
    localStorage.setItem("khidmati_user", JSON.stringify(user));
    localStorage.setItem("khidmati_session", JSON.stringify({ user, profile: profileMeta || null, updatedAt: Date.now() }));
    if (profileMeta && typeof profileMeta === "object") {
      const prevProfile = JSON.parse(localStorage.getItem("khidmati_profile") || "{}");
      localStorage.setItem("khidmati_profile", JSON.stringify({ ...prevProfile, ...profileMeta }));
    }
    window.dispatchEvent(new Event("khidmati-auth-change"));
  } catch {}
}

const OTP_STORE_KEY = "khidmati_wa_otp_v1"
const OTP_TTL_MS = 5 * 60 * 1000

function normalizePhone(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D/g, "")
  if (!digits) return ""
  if (digits.startsWith("00")) return "+" + digits.slice(2)
  if (digits.startsWith("967")) return "+" + digits
  if (digits.startsWith("0") && digits.length >= 9) return "+967" + digits.slice(1)
  if (digits.length >= 7 && digits.length <= 9) return "+967" + digits
  return "+" + digits
}

function readOtpMap() {
  try {
    return JSON.parse(localStorage.getItem(OTP_STORE_KEY) || "{}")
  } catch {
    return {}
  }
}

function writeOtpMap(map) {
  try {
    localStorage.setItem(OTP_STORE_KEY, JSON.stringify(map))
  } catch {}
}

function saveOtpChallenge(phone, code) {
  const map = readOtpMap()
  map[phone] = {
    code: String(code),
    expiresAt: Date.now() + OTP_TTL_MS,
  }
  writeOtpMap(map)
}

function verifyOtpChallenge(phone, inputCode) {
  const cleanCode = String(inputCode || "").trim()
  if (!cleanCode) {
    return { ok: false, error: "يرجى إدخال رمز التحقق المرسل عبر واتساب" }
  }
  const map = readOtpMap()
  const entry = map[phone]
  if (!entry) {
    return { ok: false, error: "لم يتم طلب رمز تحقق لهذا الرقم، اضغط إرسال رمز عبر واتساب أولاً" }
  }
  if (Date.now() > Number(entry.expiresAt || 0)) {
    delete map[phone]
    writeOtpMap(map)
    return { ok: false, error: "انتهت صلاحية رمز التحقق (5 دقائق)، أعد إرسال رمز جديد" }
  }
  if (cleanCode !== String(entry.code)) {
    return { ok: false, error: "رمز التحقق غير صحيح، تأكد من الرمز وأعد المحاولة" }
  }
  delete map[phone]
  writeOtpMap(map)
  return { ok: true }
}

async function syncProfileWithSupabase({ userId, phone, name }) {
  if (!supabase || typeof supabase.from !== "function") {
    return { name: name || "", isReturning: false }
  }

  try {
    const { data: existingByPhone, error: phoneErr } = await supabase
      .from("profiles")
      .select("*")
      .eq("phone", phone)
      .limit(1)

    if (!phoneErr && Array.isArray(existingByPhone) && existingByPhone.length > 0) {
      const existing = existingByPhone[0]
      const cleanName = (name && name.trim()) || existing.name || existing.full_name || "مستخدم"
      if (name && name.trim() && name.trim() !== existing.name) {
        const { error: updErr } = await supabase
          .from("profiles")
          .update({ name: cleanName, full_name: cleanName, updated_at: new Date().toISOString() })
          .eq("id", existing.id)
        if (updErr) {
          window.__lastProfileSyncError = updErr.message
          console.warn("Supabase update error:", updErr.message)
        }
      }
      return {
        id: existing.id || userId,
        name: cleanName,
        isReturning: true,
        profile: existing,
      }
    }

    const rawClean = String(userId || "").replace(/^phone_/, "")
    const cleanId = toValidUuid(rawClean || phone)
    const cleanName = (name && name.trim()) || "مستخدم"
    const payload = {
      id: cleanId,
      phone,
      name: cleanName,
      full_name: cleanName,
      updated_at: new Date().toISOString(),
    }

    const { error: upsertErr } = await supabase
      .from("profiles")
      .upsert(payload, { onConflict: "id" })

    if (upsertErr) {
      window.__lastProfileSyncError = upsertErr.message
      console.warn("Supabase profile sync warning:", upsertErr.message)
    } else {
      window.__lastProfileSyncError = null
    }

    return {
      id: userId,
      name: payload.name,
      isReturning: false,
      profile: payload,
    }
  } catch (err) {
    window.__lastProfileSyncError = err?.message || String(err)
    console.warn("Supabase sync skipped:", err?.message || err)
    return { name: name || "", isReturning: false }
  }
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

  async sendWhatsAppCode(rawPhone) {
    const phone = normalizePhone(rawPhone)
    const cleanDigits = phone.replace(/\D/g, "")
    if (!cleanDigits || cleanDigits.length < 9) {
      throw new Error("يرجى إدخال رقم هاتف صحيح (مثال: 771234567)")
    }
    const code = String(Math.floor(1000 + Math.random() * 9000))
    saveOtpChallenge(phone, code)

    const host = window.location.hostname || "localhost"
    const res = await fetch(`http://${host}:3001/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: cleanDigits, code }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "تعذّر إرسال رسالة واتساب، تأكد من تشغيل wa-server.js")
    }

    return { phone, cleanDigits, code, sentAutomatically: true }
  },

  async signInWithPhone({ phone: rawPhone, code = "", name = "" } = {}) {
    const phone = normalizePhone(rawPhone)
    const cleanDigits = phone.replace(/\D/g, "")
    if (!cleanDigits || cleanDigits.length < 9) {
      throw new Error("يرجى إدخال رقم هاتف صحيح")
    }

    const check = verifyOtpChallenge(phone, code)
    if (!check.ok) {
      throw new Error(check.error)
    }

    const fallbackId = "phone_" + cleanDigits
    const synced = await syncProfileWithSupabase({
      userId: fallbackId,
      phone,
      name,
    })

    const finalName = synced.name || (name && name.trim()) || "مستخدم"
    const user = {
      id: synced.id || fallbackId,
      phone,
      displayName: finalName,
      name: finalName,
      provider: "whatsapp_otp",
    }

    persistLocalSession(user, { name: finalName, phone })
    return { user, isReturning: synced.isReturning }
  },

  async signUp({ email, password, name, ...meta } = {}) {
    const cleanName = (name || "").trim() || "مستخدم"
    if (supabase?.auth?.signUp) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name: cleanName, ...meta } },
      })
      if (error) throw error
      if (data?.user) {
        persistLocalSession(data.user, { name: cleanName, email, ...meta })
        return { user: data.user }
      }
    }
    const user = {
      id: "email_" + btoa(unescape(encodeURIComponent(email))).replace(/=/g, ""),
      email,
      displayName: cleanName,
      name: cleanName,
      provider: "email",
    }
    persistLocalSession(user, { name: cleanName, email, ...meta })
    return { user }
  },

  async signIn({ email, password } = {}) {
    if (supabase?.auth?.signInWithPassword) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      if (data?.user) {
        const displayName = data.user.user_metadata?.name || email
        persistLocalSession(data.user, { name: displayName, email })
        return { user: data.user }
      }
    }
    const user = {
      id: "email_" + btoa(unescape(encodeURIComponent(email))).replace(/=/g, ""),
      email,
      displayName: email,
      name: email,
      provider: "email",
    }
    persistLocalSession(user, { email })
    return { user }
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
