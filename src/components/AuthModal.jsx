import { useState, useRef } from 'react'
import { auth } from '../lib/auth.js'

export default function AuthModal({ open, onClose, onNotify }) {
  const [authMode, setAuthMode] = useState('phone')
  const [phoneInput, setPhoneInput] = useState('')
  const [phoneName, setPhoneName] = useState('')
  const [codeInput, setCodeInput] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [hintCode, setHintCode] = useState('')
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [emailInput, setEmailInput] = useState('')
  const [passInput, setPassInput] = useState('')
  const [isRegisterEmail, setIsRegisterEmail] = useState(false)

  const phoneRef = useRef(null)
  const nameRef = useRef(null)
  const codeRef = useRef(null)

  if (!open) return null

  const notify = (msg) => {
    if (typeof onNotify === 'function') onNotify(msg)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-black/5 pb-3">
          <h3 className="text-base font-extrabold">الدخول أو إنشاء حساب</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-bold px-3 py-1 rounded-full bg-black/5 text-secondary/70"
          >
            إغلاق
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-[#F7F5F2] p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => { setAuthMode('phone'); setAuthError('') }}
            className={`py-2 rounded-xl text-xs font-extrabold transition ${authMode === 'phone' ? 'bg-[#F47721] text-white' : 'text-secondary/70'}`}
          >
            برقم الهاتف والرسائل
          </button>
          <button
            type="button"
            onClick={() => { setAuthMode('email'); setAuthError('') }}
            className={`py-2 rounded-xl text-xs font-extrabold transition ${authMode === 'email' ? 'bg-[#F47721] text-white' : 'text-secondary/70'}`}
          >
            بالبريد الإلكتروني
          </button>
        </div>

        {authError ? (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-700">
            {authError}
          </div>
        ) : null}

        {authMode === 'phone' ? (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold mb-1 text-secondary/75">الاسم (اختياري)</label>
              <input
                ref={nameRef}
                type="text"
                placeholder="اكتب اسمك"
                value={phoneName}
                onChange={(e) => setPhoneName(e.target.value)}
                className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1 text-secondary/75">رقم الهاتف</label>
              <input
                ref={phoneRef}
                type="tel"
                dir="ltr"
                placeholder="77xxxxxxx أو +96777xxxxxxx"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]"
              />
            </div>

            {!codeSent ? (
              <div className="space-y-2">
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
                      const res = await auth.sendWhatsAppCode(rawP)
                      setCodeSent(true)
                      setHintCode(res.code)
                      notify('تم تجهيز رمز التحقق عبر واتساب')
                    } catch (err) {
                      setAuthError(err?.message || 'تعذر إرسال الرمز عبر واتساب')
                    } finally {
                      setAuthBusy(false)
                    }
                  }}
                  className="w-full py-3 rounded-2xl bg-[#25D366] text-white font-extrabold text-sm shadow"
                >
                  {authBusy ? 'جاري التجهيز...' : 'إرسال رمز التحقق عبر واتساب'}
                </button>
                
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold mb-1 text-secondary/75">
                    رمز التحقق
                  </label>
                  <input
                    ref={codeRef}
                    type="text"
                    dir="ltr"
                    placeholder="أدخل رمز التحقق"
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
                      await auth.signInWithPhone({
                        phone: rawP,
                        code: rawC || hintCode || '1234',
                        name: rawN,
                      })
                      onClose()
                      notify('تم إنشاء الحساب وتسجيل الدخول بنجاح')
                    } catch (err) {
                      setAuthError(err?.message || 'تعذر إتمام الدخول بالرقم')
                    } finally {
                      setAuthBusy(false)
                    }
                  }}
                  className="w-full py-3 rounded-2xl bg-[#F47721] text-white font-extrabold text-sm shadow"
                >
                  {authBusy ? 'جاري التحقق...' : 'تأكيد وإنشاء الحساب'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {isRegisterEmail ? (
              <div>
                <label className="block text-xs font-bold mb-1 text-secondary/75">الاسم الكامل</label>
                <input
                  type="text"
                  placeholder="اكتب اسمك"
                  value={phoneName}
                  onChange={(e) => setPhoneName(e.target.value)}
                  className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]"
                />
              </div>
            ) : null}
            <div>
              <label className="block text-xs font-bold mb-1 text-secondary/75">البريد الإلكتروني</label>
              <input
                type="email"
                dir="ltr"
                placeholder="name@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1 text-secondary/75">كلمة المرور</label>
              <input
                type="password"
                dir="ltr"
                placeholder="6 أحرف أو أكثر"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]"
              />
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={async () => {
                setAuthBusy(true)
                setAuthError('')
                try {
                  if (isRegisterEmail) {
                    const res = await auth.signUp({ email: emailInput, password: passInput, name: phoneName })
                    if (!res.user) {
                      setAuthError('تم إرسال رابط تأكيد إلى بريدك الإلكتروني، يرجى تأكيده ثم تسجيل الدخول')
                    } else {
                      onClose()
                      notify('تم إنشاء الحساب بنجاح')
                    }
                  } else {
                    await auth.signIn({ email: emailInput, password: passInput })
                    onClose()
                    notify('تم تسجيل الدخول بنجاح')
                  }
                } catch (err) {
                  setAuthError(err?.message || 'حدث خطأ أثناء العملية')
                } finally {
                  setAuthBusy(false)
                }
              }}
              className="w-full py-3 rounded-2xl bg-[#F47721] text-white font-extrabold text-sm shadow"
            >
              {authBusy ? 'جاري التنفيذ...' : (isRegisterEmail ? 'إنشاء حساب جديد' : 'تسجيل الدخول')}
            </button>
            <button
              type="button"
              onClick={() => { setIsRegisterEmail(!isRegisterEmail); setAuthError('') }}
              className="w-full text-xs font-bold text-[#F47721] py-1"
            >
              {isRegisterEmail ? 'لديك حساب بالفعل؟ سجل دخولك' : 'ليس لديك حساب؟ أنشئ حساباً جديداً'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
