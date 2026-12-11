import { useState, useRef, useEffect } from 'react'
import { auth } from '../lib/auth.js'

const ALLOWED_EMAIL_DOMAINS = new Set([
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

function checkRealEmailInput(raw) {
  const email = String(raw || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "يرجى إدخال بريد إلكتروني صحيح (مثال: name@gmail.com)";
  }
  const [localPart, domainPart] = email.split("@");
  if (!localPart || localPart.length < 3) {
    return "اسم البريد قصير جداً، يرجى إدخال بريد إلكتروني حقيقي";
  }
  if (/^[a-z]{1,2}[0-9]{1,3}$/i.test(localPart)) {
    return "هذا البريد يبدو عشوائياً أو وهمياً، يرجى إدخال بريد إلكتروني حقيقي";
  }
  const badWords = ["fake", "dummy", "test", "temp", "trash", "spam", "asdf", "qwerty", "invalid", "null", "void", "abc123", "12345"];
  if (badWords.some((w) => localPart.includes(w))) {
    return "لا يُسمح باستخدام بريد وهمي أو تجريبي، يرجى إدخال بريد حقيقي";
  }
  const isEduOrGov = /\.(edu|edu\.[a-z]{2}|gov|gov\.[a-z]{2}|ac\.[a-z]{2})$/i.test(domainPart);
  if (!ALLOWED_EMAIL_DOMAINS.has(domainPart) && !isEduOrGov) {
    return "يرجى استخدام بريد إلكتروني حقيقي معروف (مثل Gmail أو Outlook أو Yahoo)";
  }
  return "";
}

export default function AuthModal({ open, onClose, onNotify }) {
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  const [accountMode, setAccountMode] = useState('login')
  const [authMethod, setAuthMethod] = useState('phone')
  const [phoneInput, setPhoneInput] = useState('')
  const [phoneName, setPhoneName] = useState('')
  const [codeInput, setCodeInput] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [emailInput, setEmailInput] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [emailName, setEmailName] = useState('')
  const [emailCodeInput, setEmailCodeInput] = useState('')
  const [emailCodeSent, setEmailCodeSent] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)

  const phoneRef = useRef(null)
  const nameRef = useRef(null)
  const codeRef = useRef(null)
  const emailRef = useRef(null)
  const emailNameRef = useRef(null)
  const emailCodeRef = useRef(null)

  if (!open) return null

  const notify = (msg) => {
    if (typeof onNotify === 'function') onNotify(msg)
  }

  const resetCodeStates = () => {
    setEmailPassword('')
    setCodeSent(false)
    setCodeInput('')
    setEmailCodeSent(false)
    setEmailCodeInput('')
    setAuthError('')
  }

  const switchAccountMode = (nextMode) => {
    setAccountMode(nextMode)
    resetCodeStates()
  }

  const switchAuthMethod = (nextMethod) => {
    setAuthMethod(nextMethod)
    resetCodeStates()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-black/5 pb-3">
          <h3 className="text-base font-extrabold">
            {accountMode === 'register'
              ? (authMethod === 'email' ? 'إنشاء حساب جديد بالبريد الإلكتروني' : 'إنشاء حساب جديد بالرقم')
              : (authMethod === 'email' ? 'تسجيل الدخول بالبريد الإلكتروني' : 'تسجيل الدخول بالرقم')}
          </h3>
          <button type="button" onClick={onClose} className="text-xs font-bold px-3 py-1 rounded-full bg-black/5 text-secondary/70">
            إغلاق
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-[#F7F5F2] p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => switchAccountMode('login')}
            className={`py-2 rounded-xl text-xs font-extrabold transition ${accountMode === 'login' ? 'bg-[#F47721] text-white' : 'text-secondary/70'}`}
          >
            لديك حساب
          </button>
          <button
            type="button"
            onClick={() => switchAccountMode('register')}
            className={`py-2 rounded-xl text-xs font-extrabold transition ${accountMode === 'register' ? 'bg-[#F47721] text-white' : 'text-secondary/70'}`}
          >
            إنشاء حساب
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-[#F7F5F2] p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => switchAuthMethod('phone')}
            className={`py-2 rounded-xl text-xs font-extrabold transition ${authMethod === 'phone' ? 'bg-secondary text-white' : 'text-secondary/70'}`}
          >
            رقم الهاتف (واتساب)
          </button>
          <button
            type="button"
            onClick={() => switchAuthMethod('email')}
            className={`py-2 rounded-xl text-xs font-extrabold transition ${authMethod === 'email' ? 'bg-secondary text-white' : 'text-secondary/70'}`}
          >
            البريد الإلكتروني
          </button>
        </div>

        {authError ? (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-700">
            {authError}
          </div>
        ) : null}

        {authMethod === 'phone' ? (
          <div className="space-y-3">
            {accountMode === 'register' ? (
              <div>
                <label className="block text-xs font-bold mb-1 text-secondary/75">الاسم</label>
                <input
                  ref={nameRef}
                  type="text"
                  placeholder="اكتب اسمك"
                  value={phoneName}
                  onChange={(e) => setPhoneName(e.target.value)}
                  disabled={codeSent}
                  className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721] disabled:bg-black/5"
                />
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-bold mb-1 text-secondary/75">رقم الهاتف</label>
              <input
                ref={phoneRef}
                type="tel"
                dir="ltr"
                placeholder="77xxxxxxx أو +96777xxxxxxx"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                disabled={codeSent}
                className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721] disabled:bg-black/5"
              />
            </div>

            {!codeSent ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={async () => {
                  const rawP = (phoneRef.current?.value ?? phoneInput).trim()
                  const rawN = (nameRef.current?.value ?? phoneName).trim()
                  setPhoneInput(rawP)
                  setPhoneName(rawN)
                  setAuthBusy(true)
                  setAuthError('')
                  try {
                    await auth.sendWhatsAppCode(rawP, { mode: accountMode, name: rawN })
                    setCodeSent(true)
                    notify('تم إرسال رمز التحقق إلى رقمك عبر واتساب')
                  } catch (err) {
                    setAuthError(err?.message || 'تعذر إرسال الرمز عبر واتساب')
                  } finally {
                    setAuthBusy(false)
                  }
                }}
                className="w-full py-3 rounded-2xl bg-[#25D366] text-white font-extrabold text-sm shadow"
              >
                {authBusy ? 'جاري الإرسال...' : accountMode === 'register' ? 'إرسال رمز إنشاء الحساب عبر واتساب' : 'إرسال رمز الدخول عبر واتساب'}
              </button>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold mb-1 text-secondary/75">رمز التحقق</label>
                  <input
                    ref={codeRef}
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    placeholder="أدخل رمز التحقق المكون من 6 أرقام"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]"
                  />
                </div>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={async () => {
                    const rawP = (phoneRef.current?.value ?? phoneInput).trim()
                    const rawN = (nameRef.current?.value ?? phoneName).trim()
                    const rawC = (codeRef.current?.value ?? codeInput).trim()
                    setAuthBusy(true)
                    setAuthError('')
                    try {
                      await auth.signInWithPhone({ phone: rawP, code: rawC, name: rawN, mode: accountMode })
                      onClose()
                      notify(accountMode === 'register' ? 'تم إنشاء الحساب وتسجيل الدخول بنجاح' : 'تم تسجيل الدخول بنجاح')
                    } catch (err) {
                      setAuthError(err?.message || 'تعذر التحقق من الرمز')
                    } finally {
                      setAuthBusy(false)
                    }
                  }}
                  className="w-full py-3 rounded-2xl bg-[#F47721] text-white font-extrabold text-sm shadow"
                >
                  {authBusy ? 'جاري التحقق...' : accountMode === 'register' ? 'تأكيد وإنشاء الحساب' : 'تأكيد وتسجيل الدخول'}
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    setCodeSent(false)
                    setCodeInput('')
                    setAuthError('')
                  }}
                  className="w-full text-xs font-bold text-secondary/70 py-1"
                >
                  تغيير الرقم أو إعادة طلب الرمز
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {accountMode === 'register' ? (
              <div>
                <label className="block text-xs font-bold mb-1 text-secondary/75">الاسم</label>
                <input
                  ref={emailNameRef}
                  type="text"
                  placeholder="اكتب اسمك"
                  value={emailName}
                  onChange={(e) => setEmailName(e.target.value)}
                  className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]"
                />
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-bold mb-1 text-secondary/75">البريد الإلكتروني</label>
              <input
                ref={emailRef}
                type="email"
                dir="ltr"
                placeholder="name@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1 text-secondary/75">
                {accountMode === 'register' ? 'كلمة سر جديدة' : 'كلمة السر'}
              </label>
              <input
                type="password"
                dir="ltr"
                placeholder={accountMode === 'register' ? 'اختر كلمة سر جديدة لحسابك' : 'أدخل كلمة السر التي أنشأتها'}
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]"
              />
            </div>

            <button
              type="button"
              disabled={authBusy}
              onClick={async () => {
                const rawEmail = (emailRef.current?.value ?? emailInput).trim()
                const rawName = (emailNameRef.current?.value ?? emailName).trim()
                setEmailInput(rawEmail)
                setEmailName(rawName)
                setAuthBusy(true)
                setAuthError('')
                try {
                  if (accountMode === 'register') {
                    const emailErr = checkRealEmailInput(rawEmail)
                    if (emailErr) {
                      throw new Error(emailErr)
                    }
                    const res = await auth.signUpWithEmailPassword({
                      email: rawEmail,
                      password: emailPassword,
                      name: rawName,
                    })
                    onClose()
                    notify(
                      'تم إنشاء الحساب وتسجيل الدخول بنجاح'
                    )
                  } else {
                    await auth.signInWithEmailPassword({
                      email: rawEmail,
                      password: emailPassword,
                    })
                    onClose()
                    notify('تم تسجيل الدخول بنجاح')
                  }
                } catch (err) {
                  setAuthError(err?.message || 'تعذر إتمام العملية')
                } finally {
                  setAuthBusy(false)
                }
              }}
              className="w-full py-3 rounded-2xl bg-[#F47721] text-white font-extrabold text-sm shadow"
            >
              {authBusy
                ? 'جاري التنفيذ...'
                : accountMode === 'register'
                  ? 'إنشاء الحساب'
                  : 'تسجيل الدخول'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
