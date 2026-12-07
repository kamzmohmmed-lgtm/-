import http from "node:http";
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from "@whiskeysockets/baileys";
import pino from "pino";

const PAIR_PHONE = "967772298921";
let sock = null;
let isConnected = false;
let pairingRequested = false;

async function startWhatsApp() {
  const { state, saveCreds } = await useMultiFileAuthState("./wa-auth-session");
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

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && req.url === "/status") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true, connected: isConnected }));
  }

  if (req.method === "POST" && req.url === "/send-otp") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", async () => {
      try {
        const { phone, code } = JSON.parse(body || "{}");
        const cleanDigits = String(phone || "").replace(/\D/g, "");
        if (!cleanDigits || cleanDigits.length < 9) {
          res.writeHead(400, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ ok: false, error: "رقم الهاتف غير صحيح" }));
        }
        if (!isConnected || !sock) {
          res.writeHead(503, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ ok: false, error: "واتساب غير متصل بعد، أكمل الربط أولاً" }));
        }

        const jid = `${cleanDigits}@s.whatsapp.net`;
        const text = `رمز التحقق الخاص بك في تطبيق *خِدمتي* هو: *${code}*\nصالح لمدة 5 دقائق.`;
        const sent = await sock.sendMessage(jid, { text });
        if (!sent?.key?.id) {
          throw new Error("واتساب لم يؤكد إنشاء الرسالة");
        }

        console.log(`📩 تم إرسال الرمز ${code} إلى +${cleanDigits} | ID: ${sent.key.id}`);
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ ok: true }));
      } catch (err) {
        console.error("Send error:", err);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ ok: false, error: err?.message || "فشل إرسال الرسالة" }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(3001, "0.0.0.0", () => {
  console.log("🚀 خادم واتساب يعمل على المنفذ 3001");
  startWhatsApp();
});
