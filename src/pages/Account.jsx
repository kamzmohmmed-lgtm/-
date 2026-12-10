import AuthModal from '../components/AuthModal.jsx'
import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  User,
  LogIn,
  LogOut,
  Trash2,
  Heart,
  ReceiptText,
  PackagePlus,
  Store as StoreIcon,
  ShieldCheck,
  Camera,
  MapPin,
  Phone,
  ChevronLeft,
  Info,
  Megaphone,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { Btn, Field, Input, Select, Sheet, EmptyState, Badge } from '../components/ui'
import { useApp } from '../context/AppContext'
import { auth } from '../lib/auth'
import { GOVERNORATES } from '../data/yemen'
import { uploadImage } from '../api'
import Logo from '../components/Logo'
import InstallApp from '../components/InstallApp'

export default function AccountPage() {
  const navigate = useNavigate()
  const { user, profile, saveProfile, notify, isOwner, city } = useApp()
  const [editOpen, setEditOpen] = useState(false)
  const [name, setName] = useState(profile?.name || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [gov, setGov] = useState(profile?.governorate || city?.governorate || '')
  const [district, setDistrict] = useState(profile?.district || city?.district || '')
  const [saving, setSaving] = useState(false)
  const [deletingAccount, setDeletingAccount] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [redirectToMerchant, setRedirectToMerchant] = useState(false)

  if (!user)
    return (
      <div className="min-h-full bg-[#F7F5F2]">
        <AppHeader />
        <div className="max-w-md mx-auto">
          <EmptyState
            icon={LogIn}
            title="مرحباً بك في خِدمتي"
            body="سجّل الدخول لحفظ طلباتك وعناوينك ومفضلتك، ومتابعة طلباتك من أي جهاز."
            action={<Btn onClick={() => setAuthModalOpen(true)} icon={LogIn}>تسجيل الدخول / إنشاء حساب بالرقم</Btn>}
          />
          <div className="px-4">
            <button onClick={() => { setRedirectToMerchant(true); setAuthModalOpen(true); }} className="w-full bg-white rounded-2xl soft-shadow p-4 flex items-center gap-3 text-right">
              <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><StoreIcon size={18} /></span>
              <span className="flex-1 text-[12.5px] font-extrabold">هل أنت تاجر؟ افتح متجرك</span>
              <ChevronLeft size={16} className="text-secondary/30" />
            </button>
            <button onClick={() => navigate('/promo')} className="mt-3 w-full bg-white rounded-2xl soft-shadow p-4 flex items-center gap-3 text-right">
              <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><Megaphone size={18} /></span>
              <span className="flex-1 text-[12.5px] font-extrabold">صور ترويجية لمشاركة التطبيق</span>
              <ChevronLeft size={16} className="text-secondary/30" />
            </button>
            <InstallApp className="mt-3" />
          </div>
        </div>
        <AuthModal open={authModalOpen} onClose={() => { setAuthModalOpen(false); if (redirectToMerchant && user) { setRedirectToMerchant(false); navigate('/merchant'); } else { setRedirectToMerchant(false); } }} onNotify={notify} />
      </div>
    )

  const displayName = profile?.name || user.displayName || user.email || 'مستخدم'
  const initial = displayName.slice(0, 1)

  async function pickAvatar(file) {
    if (!file) return
    try {
      const url = await uploadImage(file)
      await saveProfile({ avatar: url })
      notify('تم تحديث الصورة')
    } catch {
      notify('تعذّر رفع الصورة', 'error')
    }
  }

  async function saveInfo() {
    setSaving(true)
    try {
      const res = await saveProfile({ name: name.trim(), phone: phone.trim(), governorate: gov, district: district.trim() })
      setEditOpen(false)
      notify(res?._synced ? "تم حفظ التعديل" : "تم حفظ التعديل محلياً")
    } catch {
      notify('تعذّر الحفظ', 'error')
    } finally {
      setSaving(false)
    }
  }

  const rows = [
    { icon: ReceiptText, label: 'طلباتي', to: '/orders' },
    { icon: Heart, label: 'المفضلة', to: '/favorites' },
    { icon: PackagePlus, label: 'طلباتي الخاصة (اطلب ما تريد)', to: '/wanted' },
    {
      icon: StoreIcon,
      label: profile?.role === 'merchant' ? 'لوحة التاجر' : 'أنشئ متجرك على خِدمتي',
      to: '/merchant',
    },
    { icon: Megaphone, label: 'صور ترويجية لمشاركة التطبيق', to: '/promo' },
  ]

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-8">
      <AppHeader />
      <div className="max-w-3xl mx-auto w-full px-4 md:px-6 pt-4">
        <div className="bg-white rounded-3xl soft-shadow p-4 flex items-center gap-3">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-primary/10 flex items-center justify-center">
              {profile?.avatar ? <img src={profile.avatar} alt="" className="w-full h-full object-cover" /> : <span className="text-2xl font-extrabold text-primary">{initial}</span>}
            </div>
            <label className="absolute -bottom-1 -left-1 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center cursor-pointer border-2 border-white">
              <Camera size={13} />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => pickAvatar(e.target.files?.[0])} />
            </label>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[16px] font-extrabold truncate">{displayName}</h1>
              {isOwner ? <Badge color="#7C3AED" bg="#EDE9FE">مالك التطبيق</Badge> : null}
              {profile?.role === 'merchant' ? <Badge color="#15803D" bg="#DCFCE7">تاجر</Badge> : null}
            </div>
            <p className="text-[11.5px] text-secondary/45 mt-0.5">{user.email || user.displayName}</p>
            {profile?.phone ? <p className="text-[11.5px] text-secondary/45 flex items-center gap-1 mt-0.5"><Phone size={11} /> {profile.phone}</p> : null}
            {(profile?.governorate || city) ? (
              <p className="text-[11.5px] text-secondary/45 flex items-center gap-1 mt-0.5">
                <MapPin size={11} /> {profile?.district || city?.district} - {profile?.governorate || city?.governorate}
              </p>
            ) : null}
          </div>
          <button onClick={() => { setName(profile?.name || ''); setPhone(profile?.phone || ''); setEditOpen(true) }} className="text-[11.5px] font-extrabold text-primary bg-primary/10 rounded-full px-3 py-1.5">
            تعديل
          </button>
        </div>

        <div className="mt-3 bg-white rounded-3xl soft-shadow overflow-hidden divide-y divide-black/5">
          {rows.map((r) => {
            const Icon = r.icon
            return (
              <button key={r.label} onClick={() => navigate(r.to)} className="w-full flex items-center gap-3 px-4 py-3.5 text-right hover:bg-black/[0.02]">
                <span className="w-9 h-9 rounded-xl bg-[#F7F5F2] text-secondary/60 flex items-center justify-center"><Icon size={17} /></span>
                <span className="flex-1 text-[12.5px] font-bold">{r.label}</span>
                <ChevronLeft size={16} className="text-secondary/25" />
              </button>
            )
          })}
          {isOwner ? (
            <button onClick={() => navigate('/admin')} className="w-full flex items-center gap-3 px-4 py-3.5 text-right hover:bg-black/[0.02]">
              <span className="w-9 h-9 rounded-xl bg-[#F7F5F2] text-secondary/60 flex items-center justify-center"><ShieldCheck size={17} /></span>
              <span className="flex-1 text-[12.5px] font-bold">لوحة الإدارة</span>
              <ChevronLeft size={16} className="text-secondary/25" />
            </button>
          ) : null}
          <button onClick={() => navigate('/location')} className="w-full flex items-center gap-3 px-4 py-3.5 text-right hover:bg-black/[0.02]">
            <span className="w-9 h-9 rounded-xl bg-[#F7F5F2] text-secondary/60 flex items-center justify-center"><MapPin size={17} /></span>
            <span className="flex-1 text-[12.5px] font-bold">تغيير موقعي</span>
            <ChevronLeft size={16} className="text-secondary/25" />
          </button>
        </div>

        <div className="mt-3 bg-white rounded-3xl soft-shadow p-4 flex items-start gap-3">
          <Logo className="w-10 h-10 object-contain" alt="" />
          <div className="flex-1">
            <p className="text-[12.5px] font-extrabold flex items-center gap-1"><Info size={13} className="text-primary" /> عن خِدمتي</p>
            <p className="text-[11.5px] text-secondary/50 mt-1 leading-relaxed">
              سوق يمني يجمع المتاجر المحلية والزبائن في تجربة عربية سهلة. الأسعار بالريال اليمني، والدفع عند الاستلام أو بالتحويل مع إثبات.
            </p>
          </div>
        </div>

        <InstallApp className="mt-3" />

        <button
          onClick={() => auth.signOut()}
          className="mt-3 w-full bg-white rounded-2xl soft-shadow py-3.5 flex items-center justify-center gap-2 text-[12.5px] font-extrabold text-red-500"
        >
          <LogOut size={16} /> تسجيل الخروج
        </button>

        <button
          type="button"
          disabled={deletingAccount}
          onClick={async () => {
            const ok = window.confirm(
              "هل أنت متأكد من مسح الحساب؟ سيتم إنهاء الجلسة وحذف بياناتك المحلية والمرتبطة بحسابك دون ترك معلومات، ولا يمكن التراجع عن هذا الإجراء."
            )
            if (!ok) return
            setDeletingAccount(true)
            try {
              const res = await auth.deleteAccount()
              if (res && res.deleted === true) {
                notify("تم الحذف")
              } else {
                notify("تعذر الحذف")
              }
            } catch (err) {
              notify(err?.message || "تعذر الحذف")
            } finally {
              setDeletingAccount(false)
            }
          }}
          className="mt-2.5 w-full bg-red-50 border border-red-200 rounded-2xl py-3.5 flex items-center justify-center gap-2 text-[12.5px] font-extrabold text-red-600"
        >
          <Trash2 size={16} /> {deletingAccount ? "جاري مسح الحساب..." : "مسح الحساب"}
        </button>
      </div>

      <Sheet open={editOpen} onClose={() => setEditOpen(false)} title="تعديل البيانات" footer={<Btn full disabled={saving} onClick={saveInfo}>حفظ</Btn>}>
        <div className="space-y-3">
          <Field label="الاسم">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسمك الكامل" />
          </Field>
          <Field label="رقم الهاتف">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="7xxxxxxxx" />
          </Field>
          <Field label="المحافظة">
            <Select value={gov} onChange={(e) => setGov(e.target.value)}>
              <option value="">اختر</option>
              {GOVERNORATES.map((g) => (
                <option key={g.name} value={g.name}>{g.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="المدينة / المديرية">
            <Input value={district} onChange={(e) => setDistrict(e.target.value)} />
          </Field>
        </div>
      </Sheet>
          <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} onNotify={notify} />
      </div>
  )

}
