import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { X, Copy, Share2, MessageCircle, Check, Camera, Smartphone, Truck, ShieldCheck, ArrowRight } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { Btn } from '../components/ui'
import { share } from '../lib/share'
import { useApp } from '../context/AppContext'
import Logo from '../components/Logo'

const APP_URL = import.meta.env.VITE_APP_URL || (typeof window !== 'undefined' ? window.location.origin : '')

const IMG_MARKET =
  '/images/gen-d9cc2a2d-1795795379214.webp'
const IMG_DELIVERY =
  '/images/gen-2cd3894d-1795795389998.webp'
const IMG_MERCHANT =
  '/images/gen-dd81f703-1795795401849.webp'

const SHARE_TEXT = `خِدمتي — سوق يمني يجمع المتاجر المحلية والتوصيل في تطبيق واحد.
تصفّح المنتجات القريبة، اطلب ما تحتاجه، وتابع التوصيل حتى بابك.
حمّل التطبيق من هنا: ${APP_URL}`

function Qr({ size = 88, light = true }) {
  return (
    <div className={`rounded-2xl p-1.5 ${light ? 'bg-white' : 'bg-white'}`}>
      <QRCodeSVG value={APP_URL} size={size} bgColor="#FFFFFF" fgColor="#172B3A" level="M" />
    </div>
  )
}

function Brand({ small }) {
  return (
    <div className="flex items-center gap-2.5">
      <Logo
        className={`${small ? 'w-9 h-9' : 'w-11 h-11'} object-contain bg-white rounded-2xl p-1`}
        alt=""
      />
      <div className="leading-tight">
        <div className={`${small ? 'text-[19px]' : 'text-[23px]'} font-black kh-text-grad`}>خِدمتي</div>
        <div className={`${small ? 'text-[10px]' : 'text-[11px]'} text-white/65 font-bold`}>كل ما تحتاجه في مكان واحد</div>
      </div>
    </div>
  )
}

function LinkLine({ dark }) {
  return (
    <div className={`text-[10.5px] font-bold ${dark ? 'text-secondary/55' : 'text-white/70'} break-all leading-relaxed`} dir="ltr">
      {APP_URL.replace(/^https?:\/\//, '')}
    </div>
  )
}

/* ---------- البطاقات ---------- */

function StoryCard() {
  return (
    <div className="relative w-[360px] h-[640px] overflow-hidden rounded-[26px] bg-secondary">
      <img src={IMG_MARKET} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(168deg, rgba(10,21,29,0.94) 0%, rgba(23,43,58,0.74) 40%, rgba(138,58,8,0.86) 100%)',
        }}
      />
      <div className="relative h-full flex flex-col p-6 text-white">
        <Brand />

        <div className="mt-8">
          <span className="inline-block text-[10.5px] font-black bg-white/15 border border-white/25 rounded-full px-3 py-1">
            سوق يمني • توصيل محلي
          </span>
          <h2 className="mt-3 text-[31px] font-black leading-[1.25]">
            كل ما تحتاجه
            <br />
            من متاجر محافظتك
            <br />
            <span className="kh-text-grad">في تطبيق واحد</span>
          </h2>
        </div>

        <div className="mt-5 space-y-2.5 text-[12.5px] font-bold text-white/90">
          <div className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-[#6FD6AE] shrink-0" />
            متاجر موثّقة ومنتجات بأسعار واضحة
          </div>
          <div className="flex items-center gap-2">
            <Truck size={15} className="text-[#6FD6AE] shrink-0" />
            توصيل داخل محافظتك من مندوبي التطبيق
          </div>
          <div className="flex items-center gap-2">
            <Smartphone size={15} className="text-[#6FD6AE] shrink-0" />
            الدفع عند الاستلام أو بالحوالة مع إثبات
          </div>
        </div>

        <div className="mt-auto">
          <div className="bg-white/95 rounded-3xl p-3 flex items-center gap-3">
            <Qr size={78} />
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-black text-secondary">امسح الرمز وثبّت التطبيق</div>
              <LinkLine dark />
              <div className="text-[10px] font-bold text-primary mt-1">مجاني • يعمل على أندرويد و آيفون</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function SquareCard() {
  return (
    <div className="relative w-[360px] h-[360px] overflow-hidden rounded-[26px] bg-secondary">
      <img src={IMG_DELIVERY} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(120deg, rgba(10,21,29,0.95) 0%, rgba(23,43,58,0.78) 52%, rgba(244,119,33,0.35) 100%)',
        }}
      />
      <div className="relative h-full flex flex-col p-5 text-white">
        <Brand small />
        <h2 className="mt-4 text-[24px] font-black leading-[1.3]">
          اطلب من متجرك القريب…
          <br />
          <span className="kh-text-grad">ويوصلك لباب البيت</span>
        </h2>
        <p className="mt-2 text-[11.5px] font-bold text-white/70 leading-relaxed">
          تصفّح، اطلب، وتابع طلبك خطوة بخطوة حتى الاستلام.
        </p>
        <div className="mt-auto flex items-end justify-between gap-3">
          <div className="flex items-center gap-2">
            <Qr size={64} />
            <div className="max-w-[120px]">
              <div className="text-[10.5px] font-black">حمّل التطبيق الآن</div>
              <LinkLine />
            </div>
          </div>
          <div className="kh-grad-primary rounded-full px-3.5 py-2 text-[11px] font-black kh-shadow-orange">مجاناً</div>
        </div>
      </div>
    </div>
  )
}

function WideCard() {
  return (
    <div className="relative w-[400px] h-[225px] overflow-hidden rounded-[22px] bg-secondary">
      <img src={IMG_MERCHANT} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(105deg, rgba(10,21,29,0.95) 0%, rgba(23,43,58,0.82) 55%, rgba(32,164,119,0.45) 100%)',
        }}
      />
      <div className="relative h-full flex flex-col p-4 text-white">
        <div className="flex items-center justify-between">
          <Brand small />
          <span className="text-[9.5px] font-black bg-[#6FD6AE]/20 border border-[#6FD6AE]/40 text-[#B9F0DA] rounded-full px-2.5 py-1">
            للتجار
          </span>
        </div>
        <h2 className="mt-3 text-[19px] font-black leading-[1.35]">
          افتح متجرك مجاناً
          <br />
          على <span className="kh-text-grad">خِدمتي</span>
        </h2>
        <p className="mt-1 text-[10.5px] font-bold text-white/70">أضف منتجاتك وصل لعملاء محافظتك كلها.</p>
        <div className="mt-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Qr size={52} />
            <div className="max-w-[110px]">
              <div className="text-[9.5px] font-black">سجّل متجرك من التطبيق</div>
              <LinkLine />
            </div>
          </div>
          <ArrowRight size={18} className="rotate-180 text-white/70" />
        </div>
      </div>
    </div>
  )
}

const CARDS = [
  { id: 'story', label: 'ستوري واتساب (طولي)', hint: 'مقاس ٩:١٦ — للحالات والستوري', w: 360, h: 640, node: <StoryCard /> },
  { id: 'square', label: 'منشور مربّع', hint: 'مقاس ١:١ — للمجموعات والمنشورات', w: 360, h: 360, node: <SquareCard /> },
  { id: 'wide', label: 'بطاقة عريضة للتجار', hint: 'مقاس ١٦:٩ — لدعوة أصحاب المتاجر', w: 400, h: 225, node: <WideCard /> },
]

/* ---------- عرض البطاقة بالحجم الكامل ---------- */

function FitCard({ card, onClose }) {
  const [scale, setScale] = useState(0.8)

  useEffect(() => {
    const calc = () => {
      const vw = window.innerWidth || 360
      const vh = window.innerHeight || 640
      const maxW = Math.min(vw - 24, 560)
      const maxH = vh - 190
      setScale(Math.max(0.2, Math.min(maxW / card.w, maxH / card.h)))
    }
    calc()
    window.addEventListener('resize', calc)
    window.addEventListener('orientationchange', calc)
    return () => {
      window.removeEventListener('resize', calc)
      window.removeEventListener('orientationchange', calc)
    }
  }, [card])

  return createPortal(
    <div className="fixed inset-0 z-[70] bg-[#0A151D] flex flex-col">
      <div className="flex items-center justify-between px-4 pb-2" style={{ paddingTop: 'calc(env(safe-area-inset-top,0px) + 12px)' }}>
        <div>
          <div className="text-[13px] font-black text-white">{card.label}</div>
          <div className="text-[10.5px] text-white/50 font-bold">التقط لقطة شاشة الآن وأرسلها</div>
        </div>
        <button onClick={onClose} className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-center px-3">
        <div style={{ width: card.w * scale, height: card.h * scale }}>
          <div style={{ width: card.w, height: card.h, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
            {card.node}
          </div>
        </div>
      </div>

      <div className="px-4 pt-2 flex items-center justify-center gap-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom,0px) + 14px)' }}>
        <span className="text-[11px] font-bold text-white/40">١) لقطة شاشة ٢) أرسلها مع الرابط</span>
      </div>
    </div>,
    document.getElementById('app-shell') || document.body,
  )
}

/* ---------- الصفحة ---------- */

function ScaledPreview({ card, onOpen }) {
  const [scale, setScale] = useState(1)
  const [el, setEl] = useState(null)

  useEffect(() => {
    if (!el) return
    const calc = () => setScale(Math.min(1, el.clientWidth / card.w))
    calc()
    const ro = new ResizeObserver(calc)
    ro.observe(el)
    return () => ro.disconnect()
  }, [el, card.w])

  return (
    <button onClick={onOpen} className="w-full text-right group">
      <div ref={setEl} className="w-full" style={{ height: card.h * scale }}>
        <div style={{ width: card.w, height: card.h, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          {card.node}
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <Camera size={14} className="text-primary shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-[12.5px] font-extrabold text-secondary">{card.label}</div>
          <div className="text-[10.5px] text-secondary/45 font-bold">{card.hint}</div>
        </div>
        <span className="text-[10.5px] font-black text-primary">افتح</span>
      </div>
    </button>
  )
}

export default function PromoPage() {
  const navigate = useNavigate()
  const { notify } = useApp()
  const [openCard, setOpenCard] = useState(null)
  const [copied, setCopied] = useState(false)

  async function copyLink() {
    const ok = await share.copy(SHARE_TEXT)
    setCopied(ok)
    notify(ok ? 'تم نسخ الرابط والرسالة' : 'تعذّر النسخ، حدّد النص يدوياً', ok ? 'success' : 'error')
    setTimeout(() => setCopied(false), 2200)
  }

  function sendWhatsapp() {
    share.whatsapp('', SHARE_TEXT)
  }

  async function nativeShare() {
    const res = await share.link({ title: 'خِدمتي', text: SHARE_TEXT, url: APP_URL })
    if (res === 'copied') notify('تم نسخ الرابط')
    if (res === 'failed') notify('تعذّرت المشاركة', 'error')
  }

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-10">
      <AppHeader />

      <div className="max-w-3xl mx-auto w-full px-4 md:px-6 pt-4">
        <div className="kh-grad-navy rounded-3xl p-5 text-white kh-shadow-lg">
          <h1 className="text-[18px] font-black">صور ترويجية جاهزة</h1>
          <p className="text-[12px] text-white/65 font-bold mt-1.5 leading-relaxed">
            ثلاث بطاقات مصمّمة بهوية خِدمتي ومعها رمز QR ورابط التطبيق. افتح البطاقة، التقط لقطة شاشة، وأرسلها لمن تريد مع الرابط.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn onClick={copyLink} variant="primary" size="sm" icon={copied ? Check : Copy}>
              {copied ? 'تم النسخ' : 'انسخ الرابط والرسالة'}
            </Btn>
            <button
              onClick={sendWhatsapp}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#25D366] text-white px-3 py-2 text-[13px] font-bold active:scale-[0.98] transition"
            >
              <MessageCircle size={15} /> إرسال على واتساب
            </button>
            <button
              onClick={nativeShare}
              className="inline-flex items-center gap-2 rounded-2xl bg-white/15 border border-white/25 text-white px-3 py-2 text-[13px] font-bold active:scale-[0.98] transition"
            >
              <Share2 size={15} /> مشاركة
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {CARDS.map((c) => (
            <div key={c.id} className="bg-white rounded-3xl soft-shadow p-3">
              <ScaledPreview card={c} onOpen={() => setOpenCard(c)} />
            </div>
          ))}
        </div>

        <div className="mt-5 bg-white rounded-3xl soft-shadow p-4">
          <div className="text-[13px] font-black text-secondary mb-2">رسالة جاهزة للإرسال</div>
          <div className="text-[12px] text-secondary/60 font-bold leading-relaxed whitespace-pre-line bg-[#F7F5F2] rounded-2xl p-3">
            {SHARE_TEXT}
          </div>
          <div className="mt-3 flex gap-2">
            <Btn onClick={copyLink} variant="soft" size="sm" icon={Copy} full>
              نسخ الرسالة
            </Btn>
            <Btn onClick={() => navigate('/home')} variant="outline" size="sm" full>
              رجوع للتسوق
            </Btn>
          </div>
        </div>

        <div className="mt-4 text-[11px] text-secondary/40 font-bold text-center leading-relaxed px-4">
          اللقطات تُحفظ في صور جوالك، ثم ترسلها عبر واتساب أو أي تطبيق. رمز QR في البطاقة يفتح رابط التطبيق مباشرة لمن يصوّره.
        </div>
      </div>

      {openCard ? <FitCard card={openCard} onClose={() => setOpenCard(null)} /> : null}
    </div>
  )
}
