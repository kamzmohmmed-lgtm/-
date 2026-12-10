import { useState, useRef } from 'react'
import { auth } from '../lib/auth.js'

export default function AuthModal({ open, onClose, onNotify }) {
  const [accountMode, setAccountMode] = useState('login')
  const [authMethod, setAuthMethod] = useState('phone')
  const [phoneInput, setPhoneInput] = useState('')
  const [phoneName, setPhoneName] = useState('')
  const [codeInput, setCodeInput] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [emailInput, setEmailInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [emailName, setEmailName] = useState('')
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const phoneRef = useRef(null)
  const nameRef = useRef(null)
  const codeRef = useRef(null)
  const emailRef = useRef(null)
  const passwordRef = useRef(null)
  const emailNameRef = useRef(null)
  if (!open) return null
  const notify = (msg) => { if (typeof onNotify === 'function') onNotify(msg) }
  const switchAccountMode = (nextMode) => { setAccountMode(nextMode); setCodeSent(false); setCodeInput(''); setAuthError('') }
  const switchAuthMethod = (nextMethod) => { setAuthMethod(nextMethod); setCodeSent(false); setCodeInput(''); setAuthError('') }
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-black/5 pb-3">
          <h3 className="text-base font-extrabold">{accountMode === 'register' ? (authMethod === 'email' ? 'إنشاء حساب جديد بالبريد الإلكتروني' : 'إنشاء حساب جديد بالرقم') : (authMethod === 'email' ? 'تسجيل الدخول بالبريد الإلكتروني' : 'تسجيل الدخول بالرقم')}</h3>
          <button type="button" onClick={onClose} className="text-xs font-bold px-3 py-1 rounded-full bg-black/5 text-secondary/70">إغلاق</button>
        </div>
        <div className="grid grid-cols-2 gap-2 bg-[#F7F5F2] p-1 rounded-2xl">
          <button type="button" onClick={() => switchAccountMode('login')} className={`py-2 rounded-xl text-xs font-extrabold transition ${accountMode === 'login' ? 'bg-[#F47721] text-white' : 'text-secondary/70'}`}>لديك حساب</button>
          <button type="button" onClick={() => switchAccountMode('register')} className={`py-2 rounded-xl text-xs font-extrabold transition ${accountMode === 'register' ? 'bg-[#F47721] text-white' : 'text-secondary/70'}`}>إنشاء حساب</button>
        </div>
        <div className="grid grid-cols-2 gap-2 bg-[#F7F5F2] p-1 rounded-2xl">
          <button type="button" onClick={() => switchAuthMethod('phone')} className={`py-2 rounded-xl text-xs font-extrabold transition ${authMethod === 'phone' ? 'bg-secondary text-white' : 'text-secondary/70'}`}>رقم الهاتف (واتساب)</button>
          <button type="button" onClick={() => switchAuthMethod('email')} className={`py-2 rounded-xl text-xs font-extrabold transition ${authMethod === 'email' ? 'bg-secondary text-white' : 'text-secondary/70'}`}>البريد الإلكتروني</button>
        </div>
        {authError ? <div className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-700">{authError}</div> : null}
        {authMethod === 'phone' ? (
          <div className="space-y-3">
            {accountMode === 'register' ? (
              <div>
                <label className="block text-xs font-bold mb-1 text-secondary/75">الاسم</label>
                <input ref={nameRef} type="text" placeholder="اكتب اسمك" value={phoneName} onChange={(e) => setPhoneName(e.target.value)} disabled={codeSent} className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721] disabled:bg-black/5" />
              </div>
            ) : null}
            <div>
              <label className="block text-xs font-bold mb-1 text-secondary/75">رقم الهاتف</label>
              <input ref={phoneRef} type="tel" dir="ltr" placeholder="77xxxxxxx أو +96777xxxxxxx" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} disabled={codeSent} className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721] disabled:bg-black/5" />
            </div>
            {!codeSent ? (
              <button type="button" disabled={authBusy} onClick={async () => { const rawP = (phoneRef.current?.value ?? phoneInput).trim(); const rawN = (nameRef.current?.value ?? phoneName).trim(); setPhoneInput(rawP); setPhoneName(rawN); setAuthBusy(true); setAuthError(''); try { await auth.sendWhatsAppCode(rawP, { mode: accountMode, name: rawN }); setCodeSent(true); notify('تم إرسال رمز التحقق إلى رقمك عبر واتساب') } catch (err) { setAuthError(err?.message || 'تعذر إرسال الرمز عبر واتساب') } finally { setAuthBusy(false) } }} className="w-full py-3 rounded-2xl bg-[#25D366] text-white font-extrabold text-sm shadow">
                {authBusy ? 'جاري الإرسال...' : accountMode === 'register' ? 'إرسال رمز إنشاء الحساب عبر واتساب' : 'إرسال رمز الدخول عبر واتساب'}
              </button>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold mb-1 text-secondary/75">رمز التحقق</label>
                  <input ref={codeRef} type="text" inputMode="numeric" dir="ltr" placeholder="أدخل رمز التحقق المكون من 6 أرقام" value={codeInput} onChange={(e) => setCodeInput(e.target.value)} className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]" />
                </div>
                <button type="button" disabled={authBusy} onClick={async () => { const rawP = (phoneRef.current?.value ?? phoneInput).trim(); const rawN = (nameRef.current?.value ?? phoneName).trim(); const rawC = (codeRef.current?.value ?? codeInput).trim(); setAuthBusy(true); setAuthError(''); try { await auth.signInWithPhone({ phone: rawP, code: rawC, name: rawN, mode: accountMode }); onClose(); notify(accountMode === 'register' ? 'تم إنشاء الحساب وتسجيل الدخول بنجاح' : 'تم تسجيل الدخول بنجاح') } catch (err) { setAuthError(err?.message || 'تعذر التحقق من الرمز') } finally { setAuthBusy(false) } }} className="w-full py-3 rounded-2xl bg-[#F47721] text-white font-extrabold text-sm shadow">
                  {authBusy ? 'جاري التحقق...' : accountMode === 'register' ? 'تأكيد وإنشاء الحساب' : 'تأكيد وتسجيل الدخول'}
                </button>
                <button type="button" disabled={authBusy} onClick={() => { setCodeSent(false); setCodeInput(''); setAuthError('') }} className="w-full text-xs font-bold text-secondary/70 py-1">تغيير الرقم أو إعادة طلب الرمز</button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {accountMode === 'register' ? (
              <div>
                <label className="block text-xs font-bold mb-1 text-secondary/75">الاسم</label>
                <input ref={emailNameRef} type="text" placeholder="اكتب اسمك" value={emailName} onChange={(e) => setEmailName(e.target.value)} className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]" />
              </div>
            ) : null}
            <div>
              <label className="block text-xs font-bold mb-1 text-secondary/75">البريد الإلكتروني</label>
              <input ref={emailRef} type="email" dir="ltr" placeholder="name@example.com" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1 text-secondary/75">كلمة المرور</label>
              <input ref={passwordRef} type="password" dir="ltr" placeholder="أدخل كلمة المرور" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} className="w-full rounded-2xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#F47721]" />
            </div>
            <button type="button" disabled={authBusy} onClick={async () => { const rawEmail = (emailRef.current?.value ?? emailInput).trim(); const rawPass = passwordRef.current?.value ?? passwordInput; const rawName = (emailNameRef.current?.value ?? emailName).trim(); setEmailInput(rawEmail); setPasswordInput(rawPass); setEmailName(rawName); setAuthBusy(true); setAuthError(''); try { if (!rawEmail || !rawPass) throw new Error('يرجى إدخال البريد الإلكتروني وكلمة المرور'); if (accountMode === 'register') { await auth.signUp({ email: rawEmail, password: rawPass, name: rawName }); onClose(); notify('تم إنشاء الحساب بالبريد الإلكتروني بنجاح') } else { await auth.signIn({ email: rawEmail, password: rawPass }); onClose(); notify('تم تسجيل الدخول بنجاح') } } catch (err) { setAuthError(err?.message || 'تعذر إتمام العملية بالبريد الإلكتروني') } finally { setAuthBusy(false) } }} className="w-full py-3 rounded-2xl bg-[#F47721] text-white font-extrabold text-sm shadow">
              {authBusy ? (accountMode === 'register' ? 'جاري إنشاء الحساب...' : 'جاري تسجيل الدخول...') : (accountMode === 'register' ? 'إنشاء حساب بالبريد الإلكتروني' : 'تسجيل الدخول بالبريد الإلكتروني')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
