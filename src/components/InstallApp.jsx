import { useEffect, useState } from 'react'
import {
  Share,
  Copy,
  Check,
  MoreVertical,
  X,
  ExternalLink,
  Smartphone,
  AlertTriangle,
  Download,
} from 'lucide-react'
import { push } from '../lib/push'

const APP_URL =
  import.meta.env.VITE_APP_URL ||
  (typeof window !== 'undefined' ? window.location.origin : '')

const HIDE_KEY = 'khidmati_install_hidden_v1'

function detectEnv() {
  const u = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  const iOS =
    /iPad|iPhone|iPod/.test(u) ||
    (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const inApp = /(FBAN|FBAV|Instagram|Line\/|WhatsApp|Twitter|Snapchat|MicroMessenger|TikTok)/i.test(u)
  const android = /Android/i.test(u)
  let embedded = false
  try {
    embedded = window.self !== window.top
  } catch {
    embedded = true
  }
  return { iOS, inApp, android, embedded }
}

/**
 * بطاقة «ثبّت التطبيق».
 *
 * ملاحظة مهمة: هذه البطاقة لا تستدعي نافذة التثبيت الخاصة بالمتصفح إطلاقاً.
 * تلك النافذة يعرضها كروم باسم «جارٍ التثبيت» ولا يملك التطبيق سلطة إغلاقها،
 * وهي التي كانت تعلّق على بعض الأجهزة. لذلك البطاقة تعرض الطريق اليدوي فقط:
 * قائمة المتصفح ← «إضافة إلى الشاشة الرئيسية»، وهو طريق ينشئ الأيقونة مباشرة
 * ولا يمرّ بنافذة التثبيت المعلّقة.
 */
export default function InstallApp({ className = '' }) {
  const [installed, setInstalled] = useState(false)
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(HIDE_KEY) === '1'
    } catch {
      return false
    }
  })
  const [env, setEnv] = useState({ iOS: false, inApp: false, android: false, embedded: false })
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setInstalled(push.isInstalled())
    setEnv(detectEnv())
    const onInstalled = () => setInstalled(true)
    window.addEventListener('appinstalled', onInstalled)
    return () => window.removeEventListener('appinstalled', onInstalled)
  }, [])

  function hideCard() {
    setHidden(true)
    try {
      localStorage.setItem(HIDE_KEY, '1')
    } catch {
      /* تجاهل */
    }
  }

  if (installed || hidden) return null

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(APP_URL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  const iosSafari = env.iOS && !env.inApp
  const androidBrowser = env.android && !env.inApp

  return (
    <div className={`relative bg-white rounded-3xl soft-shadow p-4 ${className}`}>
      <button
        onClick={hideCard}
        aria-label="إخفاء بطاقة التثبيت"
        className="absolute top-2 left-2 w-9 h-9 rounded-full flex items-center justify-center text-secondary/40 hover:bg-black/5"
      >
        <X size={16} />
      </button>

      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Download size={18} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[12.5px] font-extrabold">أضف خِدمتي إلى شاشة جوالك</p>
          <p className="text-[11.5px] text-secondary/50 mt-1 leading-relaxed">
            أيقونة تفتح التطبيق مباشرة بدون شريط المتصفح.
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {env.embedded ? (
          <div className="rounded-2xl bg-[#FFF6EE] p-3">
            <p className="text-[12px] font-extrabold text-[#B45309] flex items-center gap-1.5">
              <AlertTriangle size={13} /> أنت داخل شاشة المعاينة
            </p>
            <p className="text-[11.5px] text-secondary/60 mt-1 leading-relaxed">
              الإضافة لا تعمل داخل المعاينة. انسخ الرابط أدناه وافتحه في متصفح جوالك، ثم أضف الأيقونة من هناك.
            </p>
          </div>
        ) : null}

        {env.inApp ? (
          <div className="rounded-2xl bg-[#FFF6EE] p-3">
            <p className="text-[12px] font-extrabold text-[#B45309]">أنت تفتح الرابط داخل تطبيق آخر</p>
            <p className="text-[11.5px] text-secondary/60 mt-1 leading-relaxed">
              روابط واتساب وفيسبوك وانستقرام تفتح داخل نافذة صغيرة لا تسمح بالإضافة. اضغط الثلاث نقاط
              <MoreVertical size={12} className="inline mx-1" />
              بالأعلى واختر «فتح في المتصفح»، ثم أكمل من هناك.
            </p>
          </div>
        ) : null}

        {!env.embedded && iosSafari ? (
          <div className="rounded-2xl bg-[#F7F5F2] p-3 space-y-1.5">
            <p className="text-[11.5px] font-extrabold">على الآيفون (Safari):</p>
            <p className="text-[11.5px] text-secondary/60 leading-relaxed">
              1) اضغط زر المشاركة <Share size={12} className="inline mx-0.5" /> في أسفل الشاشة.
            </p>
            <p className="text-[11.5px] text-secondary/60 leading-relaxed">
              2) اختر «إضافة إلى الشاشة الرئيسية».
            </p>
            <p className="text-[11.5px] text-secondary/60 leading-relaxed">
              3) اضغط «إضافة» — تظهر الأيقونة فوراً.
            </p>
            <p className="text-[11px] text-amber-700 bg-amber-50 rounded-xl px-2.5 py-1.5 mt-1 leading-relaxed">
              مهم: يجب أن يكون المتصفح Safari — كروم على الآيفون لا يضيف الأيقونات.
            </p>
          </div>
        ) : null}

        {!env.embedded && androidBrowser ? (
          <div className="rounded-2xl bg-[#F7F5F2] p-3 space-y-1.5">
            <p className="text-[11.5px] font-extrabold flex items-center gap-1.5">
              <Smartphone size={13} className="text-primary" /> على أندرويد (كروم):
            </p>
            <p className="text-[11.5px] text-secondary/60 leading-relaxed">
              1) اضغط قائمة المتصفح <MoreVertical size={12} className="inline mx-0.5" /> أعلى اليمين.
            </p>
            <p className="text-[11.5px] text-secondary/60 leading-relaxed">
              2) اختر «إضافة إلى الشاشة الرئيسية».
            </p>
            <p className="text-[11.5px] text-secondary/60 leading-relaxed">
              3) اضغط «إضافة» — الأيقونة تظهر على الشاشة الرئيسية أو في درج التطبيقات.
            </p>
            <p className="text-[11px] text-amber-700 bg-amber-50 rounded-xl px-2.5 py-1.5 mt-1 leading-relaxed">
              لا تستخدم زر «تثبيت التطبيق» من قائمة المتصفح — إن ظهرت لك رسالة «جارٍ التثبيت» فقد تبقى
              معلّقة. خيار «إضافة إلى الشاشة الرئيسية» هو الذي يعمل دائماً.
            </p>
          </div>
        ) : null}

        {!env.embedded && !iosSafari && !androidBrowser && !env.inApp ? (
          <div className="rounded-2xl bg-[#F7F5F2] p-3">
            <p className="text-[11.5px] text-secondary/60 leading-relaxed">
              افتح هذا الرابط على جوالك، ثم من قائمة المتصفح اختر «إضافة إلى الشاشة الرئيسية».
            </p>
          </div>
        ) : null}

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            onClick={copyLink}
            className="flex-1 rounded-2xl bg-primary text-white py-2.5 text-[12px] font-extrabold flex items-center justify-center gap-2"
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'تم نسخ الرابط' : 'انسخ رابط التطبيق'}
          </button>
          <a
            href={APP_URL}
            className="flex-1 rounded-2xl border border-black/10 text-secondary py-2.5 text-[12px] font-extrabold flex items-center justify-center gap-2"
          >
            <ExternalLink size={15} /> افتح الرابط
          </a>
        </div>

        <button
          onClick={hideCard}
          className="w-full text-[11px] font-bold text-secondary/40 py-1.5"
        >
          لا أريد الإضافة الآن — إخفاء البطاقة
        </button>
      </div>
    </div>
  )
}
