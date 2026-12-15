import { supabase } from "./db.js";


async function syncProfileToSupabase(freshProfile) {
  if (!supabase?.from || !freshProfile) return;
  try {
    const cleanPhone = String(freshProfile.phone || "").replace(/\D/g, "");
    const cleanName = String(freshProfile.name || "").trim();
    const cleanAvatar = String(freshProfile.avatar || "").trim();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const validUuid = freshProfile.id && uuidRegex.test(String(freshProfile.id)) ? String(freshProfile.id) : null;
    if (!validUuid && !cleanPhone) return;

    const baseData = {};
    if (cleanName) { baseData.full_name = cleanName; baseData.name = cleanName; }
    if (cleanPhone) baseData.phone = cleanPhone;
    if (cleanAvatar) baseData.avatar_url = cleanAvatar;

    if (validUuid) {
      const { error: uErr } = await supabase
        .from("profiles")
        .upsert({ id: validUuid, ...baseData }, { onConflict: "id" });
      if (uErr) console.error("syncProfileToSupabase (id) error:", uErr.message || uErr);
      return;
    }

    // في حال الدخول برقم الهاتف بدون UUID: نبحث عن سجل موجود بنهاية الرقم أو نُدرج جديداً
    const tail = cleanPhone.slice(-9);
    const { data: existingRows, error: selErr } = await supabase
      .from("profiles")
      .select("id, phone")
      .ilike("phone", "%" + tail)
      .limit(1);

    if (selErr) {
      console.error("syncProfileToSupabase (select) error:", selErr.message || selErr);
      return;
    }

    if (Array.isArray(existingRows) && existingRows.length > 0) {
      const targetId = existingRows[0].id;
      const { error: updErr } = await supabase
        .from("profiles")
        .update(baseData)
        .eq("id", targetId);
      if (updErr) console.error("syncProfileToSupabase (update) error:", updErr.message || updErr);
    } else {
      const { error: insErr } = await supabase
        .from("profiles")
        .insert(baseData);
      if (insErr) console.error("syncProfileToSupabase (insert) error:", insErr.message || insErr);
    }
  } catch (err) {
    console.error("syncProfileToSupabase exception:", err?.message || err);
  }
}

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
    syncProfileToSupabase(freshProfile);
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

function normalizeEmail(rawEmail) {
  return String(rawEmail || "").trim().toLowerCase()
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

const BLOCKED_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "fake.com",
  "temp.com",
  "dummy.com",
  "mailinator.com",
  "tempmail.com",
  "10minutemail.com",
  "guerrillamail.com",
  "yopmail.com",
  "throwaway.email",
  "trashmail.com",
  "getnada.com",
  "sharklasers.com",
  "dispostable.com"
]);

function validateStrictEmail(rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!email || !isValidEmail(email)) {
    throw new Error("يرجى إدخال بريد إلكتروني صحيح (مثال: name@gmail.com)");
  }
  const [localPart, domainPart] = email.split("@");
  if (!localPart || localPart.length < 3 || !domainPart || !domainPart.includes(".")) {
    throw new Error("يرجى إدخال بريد إلكتروني صحيح وحقيقي");
  }
  if (/^[a-z]{1,2}[0-9]{1,3}$/i.test(localPart)) {
    throw new Error("البريد المدخل يبدو وهمياً أو عشوائياً، يرجى إدخال بريد إلكتروني حقيقي");
  }
  const blockedLocalKeywords = [
    "fake",
    "dummy",
    "test",
    "temp",
    "trash",
    "spam",
    "asdf",
    "qwerty",
    "invalid",
    "null",
    "void",
    "abc123",
    "12345"
  ];
  if (blockedLocalKeywords.some((k) => localPart.includes(k))) {
    throw new Error("لا يُسمح باستخدام بريد وهمي أو تجريبي، يرجى إدخال بريد حقيقي");
  }
  const parts = domainPart.split(".");
  const tld = parts[parts.length - 1];
  if (!tld || tld.length < 2 || !/^[a-z]+$/.test(tld)) {
    throw new Error("يرجى إدخال بريد إلكتروني بنطاق صحيح");
  }
  const trustedDomains = new Set([
    "gmail.com",
    "googlemail.com",
    "outlook.com",
    "hotmail.com",
    "live.com",
    "msn.com",
    "yahoo.com",
    "ymail.com",
    "icloud.com",
    "me.com",
    "mac.com",
    "proton.me",
    "protonmail.com",
    "zoho.com",
    "aol.com",
    "gmx.com"
  ]);
  const isEducationalOrGov = /.(edu|edu.[a-z]{2}|gov|gov.[a-z]{2}|ac.[a-z]{2})$/i.test(domainPart);
  if (
    BLOCKED_EMAIL_DOMAINS.has(domainPart) ||
    domainPart.endsWith(".test") ||
    domainPart.endsWith(".local") ||
    domainPart.endsWith(".invalid") ||
    domainPart.includes("tempmail") ||
    domainPart.includes("fakemail") ||
    domainPart.includes("throwaway") ||
    domainPart.includes("mailinator") ||
    (!trustedDomains.has(domainPart) && !isEducationalOrGov)
  ) {
    throw new Error("يرجى استخدام بريد إلكتروني حقيقي معروف (مثل Gmail أو Outlook أو Yahoo)");
  }
  return email;
}

async function isEmailAlreadyRegisteredInRecords(email) {
  try {
    if (!supabase?.from) return false;
    const { data, error } = await supabase
      .from("app_records_v2")
      .select("id, payload")
      .limit(500);
    if (error || !Array.isArray(data)) return false;
    return data.some((row) => {
      const pObj = row?.payload || {};
      const rowEmail = normalizeEmail(
        pObj.email || pObj.user_email || pObj.contact_email || row?.email || ""
      );
      return rowEmail && rowEmail === email;
    });
  } catch {
    return false;
  }
}

function getWaServerBaseUrl() {
  try {
    const saved = localStorage.getItem("khidmati_wa_server_url")
    if (saved && String(saved).trim()) {
      return String(saved).trim().replace(/\/+$/, "")
    }
  } catch {}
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

let _waUrlCache = "";
let _waUrlTime = 0;
const normWa = (v) => String(v || "").trim().replace(/\/+$/, "");
function getLocalWaFallback() {
  try { const x = localStorage.getItem("khidmati_wa_server_url"); if (normWa(x)) return normWa(x); } catch {}
  if (normWa(import.meta.env?.VITE_WA_SERVER_URL)) return normWa(import.meta.env.VITE_WA_SERVER_URL);
  return (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") ? "http://localhost:3001" : "";
}
async function resolveWaServerBaseUrl() {
  const now = Date.now();
  if (_waUrlCache && now - _waUrlTime < 15000) return _waUrlCache;
  try {
    if (supabase?.from) {
      const { data, error } = await supabase.from("app_records_v2").select("data, updated_at").eq("collection_name", "wa_config").order("updated_at", { ascending: false }).limit(1);
      if (!error && data?.[0]?.data?.url && normWa(data[0].data.url)) {
        _waUrlCache = normWa(data[0].data.url);
        _waUrlTime = now;
        try { localStorage.setItem("khidmati_wa_server_url", _waUrlCache); } catch {}
        return _waUrlCache;
      }
    }
  } catch {}
  const fb = getLocalWaFallback();
  if (fb) { _waUrlCache = fb; _waUrlTime = now; }
  return fb;
}
async function postWaEndpoint(endpointPath, payload) {
  const base = await resolveWaServerBaseUrl()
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

async function checkEmailAccountExists(email) {
  if (!supabase?.from) return null
  try {
    const { data, error } = await supabase
      .from("app_records_v2")
      .select("id")
      .ilike("payload->>email", email)
      .limit(1)
    if (error) return null
    return Array.isArray(data) && data.length > 0
  } catch {
    return null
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
    persistLocalSession(user, { name: String(name || "").trim() || user.displayName || user.name, phone: user.phone || phone });
    await syncProfileToSupabase({
      id: user.id || null,
      name: String(name || "").trim() || user.displayName || user.name || "",
      phone: user.phone || phone || "",
      avatar: user.user_metadata?.avatar || ""
    });
    return { user, isReturning: cleanMode === "login" }
  },

  async sendEmailCode(rawEmail, { mode = "login", name = "" } = {}) {
    const email = normalizeEmail(rawEmail)
    const cleanName = String(name || "").trim()
    if (!email || !isValidEmail(email)) {
      throw new Error("يرجى إدخال بريد إلكتروني صحيح")
    }
    if (!supabase?.auth?.signInWithOtp) {
      throw new Error("خدمة رمز التحقق عبر البريد الإلكتروني غير متاحة حالياً")
    }

    const exists = await checkEmailAccountExists(email)
    if (exists === true && mode === "register") {
      throw new Error("هذا البريد الإلكتروني مسجل مسبقاً، يرجى اختيار «لديك حساب» لتسجيل الدخول")
    }
    if (exists === false && mode === "login") {
      throw new Error("لا يوجد حساب مسجل بهذا البريد الإلكتروني، يرجى اختيار «إنشاء حساب» أولاً")
    }

    const shouldCreateUser = mode === "register"
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser,
        data: cleanName ? { name: cleanName } : undefined,
      },
    })

    if (error) {
      const msg = String(error.message || "").toLowerCase()
      if (msg.includes("rate") || msg.includes("too many") || msg.includes("limit") || msg.includes("security purposes")) {
        throw new Error("تم إرسال رمز مسبقاً، يرجى الانتظار قليلاً قبل إعادة المحاولة")
      }
      if (msg.includes("signups not allowed") || msg.includes("user not found") || msg.includes("not found")) {
        throw new Error(
          mode === "login"
            ? "لا يوجد حساب مسجل بهذا البريد الإلكتروني، يرجى اختيار «إنشاء حساب» أولاً"
            : "تعذر إنشاء حساب جديد بهذا البريد الإلكتروني حالياً"
        )
      }
      throw new Error("تعذر إرسال رمز التحقق إلى البريد الإلكتروني، حاول مرة أخرى")
    }

    return {
      email,
      exists,
      sentAutomatically: true,
    }
  },

  async verifyEmailCode({ email: rawEmail, code = "", name = "", mode = "login" } = {}) {
    const email = normalizeEmail(rawEmail)
    const token = String(code || "").trim()
    const cleanName = String(name || "").trim()

    if (!email || !isValidEmail(email)) {
      throw new Error("يرجى إدخال بريد إلكتروني صحيح")
    }
    if (!token) {
      throw new Error("يرجى إدخال رمز التحقق المرسل إلى بريدك الإلكتروني")
    }
    if (!supabase?.auth?.verifyOtp) {
      throw new Error("خدمة التحقق من الرمز غير متاحة حالياً")
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    })

    if (error) {
      const msg = String(error.message || "").toLowerCase()
      if (msg.includes("expired")) {
        throw new Error("انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد")
      }
      throw new Error("رمز التحقق غير صحيح أو منتهي الصلاحية")
    }

    let user = data?.user || data?.session?.user
    if (!user) {
      throw new Error("تعذر إتمام تسجيل الدخول بعد التحقق من الرمز")
    }

    if (cleanName && user.user_metadata?.name !== cleanName && supabase.auth.updateUser) {
      try {
        const { data: updated } = await supabase.auth.updateUser({ data: { name: cleanName } })
        if (updated?.user) user = updated.user
      } catch {}
    }

    const displayName = cleanName || user.user_metadata?.name || email
    persistLocalSession(user, { name: displayName, email })
    return { user, isReturning: mode === "login" }
  },

  async signUp({ email, password, name, ...meta } = {}) {
    return this.sendEmailCode(email, { mode: "register", name, ...meta })
  },

  async signIn({ email, password } = {}) {
    return this.sendEmailCode(email, { mode: "login" })
  },

  async signOut() {
    try {
      if (supabase?.auth?.signOut) {
        await supabase.auth.signOut()
      }
    } catch {}
    persistLocalSession(null)
  },
  async signInWithEmailPassword({ email, password } = {}) {
    const cleanEmail = validateStrictEmail(email);
    const cleanPassword = String(password || "");
    if (!cleanPassword) {
      throw new Error("يرجى إدخال كلمة السر");
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: cleanPassword,
    });
    if (error) {
      const msg = String(error.message || "").toLowerCase();
      if (msg.includes("invalid login credentials")) {
        throw new Error("البريد الإلكتروني أو كلمة السر غير صحيحة");
      }
      if (msg.includes("email not confirmed")) {
        throw new Error("هذا البريد يحتاج إلى تأكيد قبل تسجيل الدخول");
      }
      throw new Error(error.message || "تعذر تسجيل الدخول");
    }
    const user = data?.user || data?.session?.user;
    if (user) {
      const displayName = user.user_metadata?.name || cleanEmail.split("@")[0];
      persistLocalSession(user, { name: displayName, email: cleanEmail });
    }
    return { user, session: data?.session || null };
  },

  async signUpWithEmailPassword({ email, password, name } = {}) {
    const cleanEmail = validateStrictEmail(email);
    const cleanPassword = String(password || "");
    const cleanName = String(name || "").trim();
    if (!cleanPassword) {
      throw new Error("يرجى إدخال كلمة سر جديدة لحسابك");
    }
    if (cleanPassword.length < 6) {
      throw new Error("يجب أن تتكون كلمة السر من 6 أحرف أو أكثر");
    }
    const existsInRecords = await isEmailAlreadyRegisteredInRecords(cleanEmail);
    if (existsInRecords) {
      throw new Error("هذا البريد الإلكتروني مسجل مسبقاً، يرجى تسجيل الدخول.");
    }
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: cleanPassword,
      options: cleanName ? { data: { name: cleanName } } : undefined,
    });
    if (error) {
      const msg = String(error.message || "").toLowerCase();
      if (
        msg.includes("already") ||
        msg.includes("registered") ||
        msg.includes("exists") ||
        msg.includes("duplicate")
      ) {
        throw new Error("هذا البريد الإلكتروني مسجل مسبقاً، يرجى تسجيل الدخول.");
      }
      if (msg.includes("password")) {
        throw new Error("كلمة السر ضعيفة أو غير مطابقة للشروط، اختر كلمة سر أقوى");
      }
      throw new Error(error.message || "تعذر إنشاء الحساب");
    }
    const identities = data?.user?.identities;
    if (Array.isArray(identities) && identities.length === 0) {
      throw new Error("هذا البريد الإلكتروني مسجل مسبقاً، يرجى تسجيل الدخول.");
    }
    const user = data?.user || data?.session?.user;
    if (user && data?.session) {
      const displayName = cleanName || user.user_metadata?.name || cleanEmail.split("@")[0];
      persistLocalSession(user, { name: displayName, email: cleanEmail });
    }
    return {
      user,
      session: data?.session || null,
      requiresConfirmation: !data?.session,
    };
  },

  async deleteAccount() {
    let verifiedUser = null;
    let rawPhone = "";
    let rawUserId = "";

    try {
      if (supabase?.auth?.getUser) {
        const { data } = await supabase.auth.getUser();
        if (data?.user) verifiedUser = data.user;
      }
    } catch {}

    try {
      const rawProfile = localStorage.getItem("khidmati_profile");
      if (rawProfile) {
        const p = JSON.parse(rawProfile);
        rawPhone = String(p?.phone || "").replace(/\D/g, "");
        rawUserId = String(p?.id || "").trim();
      }
    } catch {}

    if (!rawPhone) {
      try {
        const rawUser = localStorage.getItem("khidmati_user");
        if (rawUser) {
          const u = JSON.parse(rawUser);
          if (!verifiedUser) verifiedUser = u;
          rawPhone = String(u?.phone || "").replace(/\D/g, "");
          if (!rawUserId) rawUserId = String(u?.id || "").trim();
        }
      } catch {}
    }

    if (!rawPhone && verifiedUser?.phone) {
      rawPhone = String(verifiedUser.phone).replace(/\D/g, "");
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const cleanUuid =
      (verifiedUser?.id && uuidRegex.test(String(verifiedUser.id)) ? String(verifiedUser.id) : null) ||
      (rawUserId && uuidRegex.test(rawUserId) ? rawUserId : null);

    if (supabase?.rpc && (cleanUuid || rawPhone)) {
      const { error: rpcErr } = await supabase.rpc("delete_current_user_full", {
        p_phone: rawPhone || null,
        p_user_id: cleanUuid,
      });
      if (rpcErr) {
        throw new Error(rpcErr.message || "فشل حذف الحساب من الخادم");
      }
    }

    if (supabase?.from) {
      if (cleanUuid) {
        try { await supabase.from("profiles").delete().eq("id", cleanUuid); } catch {}
      }
      if (rawPhone && rawPhone.length >= 7) {
        const tail = rawPhone.slice(-9);
        try { await supabase.from("profiles").delete().ilike("phone", "%" + tail); } catch {}
      }
    }

    try {
      if (supabase?.auth?.signOut) {
        await supabase.auth.signOut({ scope: "local" }).catch(() => supabase.auth.signOut());
      }
    } catch {}

    persistLocalSession(null);
    return { deleted: true };
  },
}
