const MAX_BODY_BYTES = 16384;
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from "@whiskeysockets/baileys";
import pino from "pino";

// تحميل متغيرات البيئة من ملف .env إن وُجد دون الحاجة لمكتبات إضافية
const envPath = path.resolve(".env");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const PAIR_PHONE = process.env.PAIR_PHONE || "967772298921";
const SUPABASE_URL = process.env.SUPABASE_URL || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

let sock = null;
let isConnected = false;
let pairingRequested = false;

const otpStore = new Map();
const rateLimitStore = new Map();

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_SEND_PER_WINDOW = 5;

function normalizePhoneE164(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) {
    const rest = digits.slice(2);
    return rest.length >= 9 ? "+" + rest : "";
  }
  if (digits.startsWith("967")) {
    return digits.length >= 12 ? "+" + digits : "";
  }
  if (digits.startsWith("0") && digits.length >= 9) {
    return "+967" + digits.slice(1);
  }
  if (digits.length >= 7 && digits.length <= 9) {
    return "+967" + digits;
  }
  return digits.length >= 9 ? "+" + digits : "";
}

function hashCode(code, phone) {
  return crypto.createHash("sha256").update(`${phone}:${code}`).digest("hex");
}

function isRateLimited(key) {
  const now = Date.now();
  const entry = rateLimitStore.get(key);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    rateLimitStore.set(key, { count: 1, windowStart: now });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_SEND_PER_WINDOW;
}

async function supabaseRequest(apiPath, { method = "GET", body = null } = {}) {
  if (!SUPABASE_URL || SUPABASE_SERVICE_ROLE_KEY === "" || SUPABASE_URL.includes("YOUR_PROJECT_REF") || SUPABASE_SERVICE_ROLE_KEY.includes("YOUR_SERVICE_ROLE_KEY")) {
    throw new Error("تأكد من وضع SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY الحقيقيين داخل ملف .env");
  }
  const url = `${SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/${apiPath}`;
  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      Prefer: "return=representation",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.message || `خطأ من قاعدة البيانات (${res.status})`);
  }
  return data;
}

async function findProfileByPhone(phone) {
  const encoded = encodeURIComponent(phone);
  const rows = await supabaseRequest(`profiles?phone=eq.${encoded}&limit=1`);
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

async function createProfileRecord({ phone, name }) {
  const cleanName = String(name || "").trim() || "مستخدم";
  const rows = await supabaseRequest("profiles", {
    method: "POST",
    body: {
      phone,
      name: cleanName,
      full_name: cleanName,
      updated_at: new Date().toISOString(),
    },
  });
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

async function startWhatsApp() {
  const { state, saveCreds } = await useMultiFileAuthState(process.env.WA_AUTH_DIR || "./wa-auth-session");
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: "silent" }),
    printQRInTerminal: false,
    browser: ["Ubuntu", "Chrome", "22.04"],
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;

    if (!sock.authState.creds.registered && !pairingRequested) {
      pairingRequested = true;
      setTimeout(async () => {
        try {
          const code = await sock.requestPairingCode(PAIR_PHONE);
          console.log("\n==========================================");
          console.log("🔑 رمز الربط لواتساب (8 خانات):", code);
          console.log("افتح واتساب -> الأجهزة المرتبطة -> ربط جهاز -> الربط برقم الهاتف بدلاً من ذلك");
          console.log("==========================================\n");
        } catch (err) {
          pairingRequested = false;
          console.error("تعذّر طلب رمز الربط:", err?.message || err);
        }
      }, 2500);
    }

    if (connection === "open") {
      isConnected = true;
      console.log("\n✅ تم ربط واتساب بنجاح! الخادم جاهز لإرسال رموز التحقق.");
    }

    if (connection === "close") {
      isConnected = false;
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log("⚠️ انقطع الاتصال، إعادة المحاولة:", shouldReconnect);
      if (shouldReconnect) setTimeout(startWhatsApp, 3000);
    }
  });
}

function sendJson(res, statusCode, payload) {
  if (res.writableEnded || res.destroyed) return;
  try {
    const body = JSON.stringify(payload);
    res.writeHead(statusCode, {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": Buffer.byteLength(body, "utf8"),
    });
    res.end(body);
  } catch (e) {
    console.error("sendJson error:", e?.message || e);
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error("حجم الطلب كبير جداً"));
        return;
      }
      body += chunk;
      if (body.length > 16384) {
        reject(new Error("حجم الطلب كبير جداً"));
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(new Error("صيغة JSON غير صحيحة"));
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && req.url === "/status") {
    return sendJson(res, 200, { ok: true, connected: isConnected });
  }

  if (req.method === "POST" && req.url === "/otp/send") {
    try {
      const { phone: rawPhone, mode = "login", name = "" } = await readJsonBody(req);
      const phone = normalizePhoneE164(rawPhone);
      const cleanMode = mode === "register" ? "register" : "login";

      if (!phone) {
        return sendJson(res, 400, { ok: false, error: "يرجى إدخال رقم هاتف صحيح" });
      }

      const clientIp = req.socket?.remoteAddress || "unknown";
      if (isRateLimited(`send:${phone}`) || isRateLimited(`ip:${clientIp}`)) {
        return sendJson(res, 429, { ok: false, error: "تم تجاوز حد طلب الرموز مؤقتاً، حاول لاحقاً" });
      }

      if (!isConnected || !sock) {
        return sendJson(res, 503, { ok: false, error: "واتساب غير متصل حالياً، أكمل الربط أولاً" });
      }

      const existingUser = await findProfileByPhone(phone);

      if (cleanMode === "register" && existingUser) {
        return sendJson(res, 409, {
          ok: false,
          codeError: "ALREADY_EXISTS",
          error: "هذا الرقم مسجل بالفعل، انتقل إلى (لديك حساب) لتسجيل الدخول",
        });
      }

      if (cleanMode === "login" && !existingUser) {
        return sendJson(res, 404, {
          ok: false,
          codeError: "NOT_FOUND",
          error: "لا يوجد حساب بهذا الرقم، انتقل إلى (إنشاء حساب) أولاً",
        });
      }

      const otpCode = String(crypto.randomInt(100000, 999999));
      otpStore.set(phone, {
        codeHash: hashCode(otpCode, phone),
        mode: cleanMode,
        name: String(name || "").trim(),
        expiresAt: Date.now() + OTP_TTL_MS,
        attempts: 0,
      });

      const waDigits = phone.replace(/\D/g, "");
      const jid = `${waDigits}@s.whatsapp.net`;
      const actionLabel = cleanMode === "register" ? "إنشاء حساب جديد" : "تسجيل الدخول";
      const text = `رمز التحقق الخاص بك في تطبيق *خِدمتي* (${actionLabel}) هو: *${otpCode}*\nصالح لمدة 5 دقائق.`;

      const sent = await sock.sendMessage(jid, { text });
      if (!sent?.key?.id) {
        throw new Error("واتساب لم يؤكد إرسال الرسالة");
      }

      return sendJson(res, 200, {
        ok: true,
        phone,
        expiresInSeconds: 300,
      });
    } catch (err) {
      console.error("OTP send error:", err);
      return sendJson(res, 500, { ok: false, error: err?.message || "فشل إرسال رمز التحقق" });
    }
  }

  if (req.method === "POST" && req.url === "/otp/verify") {
    try {
      const { phone: rawPhone, code = "", mode = "login", name = "" } = await readJsonBody(req);
      const phone = normalizePhoneE164(rawPhone);
      const cleanMode = mode === "register" ? "register" : "login";
      const cleanCode = String(code || "").trim();

      if (!phone || !cleanCode) {
        return sendJson(res, 400, { ok: false, error: "الرقم ورمز التحقق مطلوبان" });
      }

      const record = otpStore.get(phone);
      if (!record) {
        return sendJson(res, 400, { ok: false, error: "لم يتم طلب رمز تحقق لهذا الرقم أو انتهت صلاحيته" });
      }

      if (Date.now() > record.expiresAt) {
        otpStore.delete(phone);
        return sendJson(res, 400, { ok: false, error: "انتهت صلاحية رمز التحقق، أعد الإرسال" });
      }

      if (record.attempts >= MAX_OTP_ATTEMPTS) {
        otpStore.delete(phone);
        return sendJson(res, 429, { ok: false, error: "تجاوزت الحد المسموح لمحاولات إدخال الرمز" });
      }

      if (hashCode(cleanCode, phone) !== record.codeHash) {
        record.attempts += 1;
        otpStore.set(phone, record);
        return sendJson(res, 400, { ok: false, error: "رمز التحقق غير صحيح" });
      }

      otpStore.delete(phone);

      let profile = await findProfileByPhone(phone);

      if (cleanMode === "register") {
        if (profile) {
          return sendJson(res, 409, { ok: false, error: "هذا الحساب مسجل مسبقاً، يرجى تسجيل الدخول" });
        }
        profile = await createProfileRecord({
          phone,
          name: name || record.name || "مستخدم",
        });
      } else {
        if (!profile) {
          return sendJson(res, 404, { ok: false, error: "الحساب غير موجود، يرجى إنشاء حساب أولاً" });
        }
      }

      const displayName = profile?.name || profile?.full_name || name || "مستخدم";
      return sendJson(res, 200, {
        ok: true,
        user: {
          id: profile?.id || `phone_${phone.replace(/\D/g, "")}`,
          phone,
          name: displayName,
          displayName,
          provider: "whatsapp_otp",
        },
      });
    } catch (err) {
      console.error("OTP verify error:", err);
      return sendJson(res, 500, { ok: false, error: err?.message || "فشل التحقق من الرمز" });
    }
  }

  res.writeHead(404);
  res.end();
});

const PORT = Number(process.env.PORT) || 3001;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 خادم واتساب يعمل على المنفذ ${PORT}`);
  startWhatsApp();
});
