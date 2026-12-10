const fs = require("fs");

const authPath = "src/lib/auth.js";
let code = fs.readFileSync(authPath, "utf8");

const blockStart = code.indexOf('if (supabase?.from && (verifiedUser?.id || verifiedEmail))');
const signOutBlock = code.indexOf('try {\n      if (supabase?.auth?.signOut)');

if (blockStart === -1 || signOutBlock === -1 || signOutBlock <= blockStart) {
  console.log("BLOCK_NOT_FOUND");
  process.exit(1);
}

const replacementBlock = `if (supabase?.from) {
      try {
        let rawPhone = "";
        let rawUserId = "";
        try {
          const uRaw = localStorage.getItem("khidmati_user");
          if (uRaw) {
            const uParsed = JSON.parse(uRaw);
            rawPhone = String(uParsed?.phone || uParsed?.mobile || "").replace(/\\D/g, "");
            rawUserId = String(uParsed?.id || uParsed?.customerId || "");
          }
        } catch {}
        if (!rawPhone && verifiedUser?.phone) {
          rawPhone = String(verifiedUser.phone).replace(/\\D/g, "");
        }

        const { data: rows } = await supabase
          .from("app_records_v2")
          .select("record_id, owner_id, data")
          .limit(1000);

        if (Array.isArray(rows)) {
          const targetIds = rows
            .filter((row) => {
              const p = row?.data && typeof row.data === "object" ? row.data : {};
              const ownerId = row?.owner_id || p.user_id || p.owner_id || p.uid || p.userId || p.created_by || "";
              const rowEmail = normalizeEmail(
                p.email || p.user_email || p.contact_email || p.customer_email || ""
              );
              const rowCustId = String(p.customerId || p.customer_id || p.phone || "");
              const cleanRowPhone = rowCustId.replace(/\\D/g, "");

              const matchUid =
                (verifiedUser?.id && ownerId && String(ownerId) === String(verifiedUser.id)) ||
                (rawUserId && ownerId && String(ownerId) === rawUserId) ||
                (rawUserId && rowCustId && rowCustId === rawUserId);

              const matchEmail =
                verifiedEmail && rowEmail && rowEmail === verifiedEmail;

              const matchPhone =
                rawPhone &&
                (cleanRowPhone === rawPhone || rowCustId === "phone_" + rawPhone);

              return Boolean(matchUid || matchEmail || matchPhone);
            })
            .map((row) => row.record_id)
            .filter(Boolean);

          for (const recId of targetIds) {
            try {
              await supabase
                .from("app_records_v2")
                .delete()
                .eq("record_id", recId);
            } catch {}
          }
        }
      } catch {}
    }

    `;

code = code.slice(0, blockStart) + replacementBlock + code.slice(signOutBlock);
fs.writeFileSync(authPath, code, "utf8");
console.log("FIXED_DELETE_BY_RECORD_ID");
