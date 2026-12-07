import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, Check, ChevronLeft, Search } from 'lucide-react'
import { GOVERNORATES, districtsOf } from '../data/yemen'
import { useApp } from '../context/AppContext'
import { Input } from '../components/ui'
import Logo from '../components/Logo'

export default function LocationPage() {
  const navigate = useNavigate()
  const { city, saveCity } = useApp()
  const [gov, setGov] = useState(city?.governorate || '')
  const [district, setDistrict] = useState(city?.district || '')
  const [manual, setManual] = useState('')
  const [query, setQuery] = useState('')

  const filtered = GOVERNORATES.filter((g) => g.name.includes(query.trim()))
  const districts = gov ? districtsOf(gov) : []

  const canContinue = Boolean(gov && (district || manual.trim()))

  function submit() {
    const chosen = district || manual.trim()
    saveCity({ governorate: gov, district: chosen })
    navigate('/home', { replace: true })
  }

  return (
    <div className="h-full min-h-[100dvh] bg-white flex flex-col">
      <div className="bg-[#172B3A] text-white px-5 pt-[calc(env(safe-area-inset-top,0px)+1.5rem)] pb-8 rounded-b-[36px] relative overflow-hidden">
        <div className="absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-[#F47721]/25 blur-2xl" />
        <div className="flex items-center gap-3 relative">
          <Logo className="w-12 h-12 object-contain bg-white rounded-2xl p-1.5 shadow" />
          <div>
            <div className="text-xl font-extrabold leading-none">أهلاً بك في <span className="kh-text-grad">خِدمتي</span></div>
            <div className="text-[12px] text-white/65 mt-1">اختر موقعك لنعرض لك المتاجر القريبة منك</div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 -mt-4">
        <div className="bg-white rounded-3xl card-shadow p-4">
          <div className="flex items-center gap-2 mb-3">
            <MapPin size={18} className="text-[#F47721]" />
            <h2 className="text-[15px] font-extrabold">المحافظة</h2>
          </div>
          <div className="relative mb-3">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary/35" />
            <Input placeholder="ابحث عن محافظة…" value={query} onChange={(e) => setQuery(e.target.value)} className="pr-9" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[38vh] overflow-y-auto pl-1">
            {filtered.map((g) => {
              const active = gov === g.name
              return (
                <button
                  key={g.name}
                  onClick={() => {
                    setGov(g.name)
                    setDistrict('')
                    setManual('')
                  }}
                  className={`rounded-2xl px-3 py-2.5 text-[13px] font-bold text-right transition border ${
                    active ? 'bg-[#F47721] text-white border-[#F47721]' : 'bg-white border-black/10 text-secondary/75 hover:border-[#F47721]/40'
                  }`}
                >
                  <span className="flex items-center justify-between gap-1">
                    {g.name}
                    {active ? <Check size={14} /> : null}
                  </span>
                </button>
              )
            })}
            {!filtered.length ? <p className="col-span-full text-center text-xs text-secondary/40 py-4">لا توجد نتائج</p> : null}
          </div>
        </div>

        {gov ? (
          <div className="bg-white rounded-3xl card-shadow p-4 mt-4 anim-fade-up">
            <h2 className="text-[15px] font-extrabold mb-3">المدينة / المديرية</h2>
            {districts.length ? (
              <div className="flex flex-wrap gap-2 mb-3">
                {districts.map((d) => {
                  const active = district === d
                  return (
                    <button
                      key={d}
                      onClick={() => {
                        setDistrict(d)
                        setManual('')
                      }}
                      className={`rounded-full px-3.5 py-2 text-[12.5px] font-bold border transition ${
                        active ? 'bg-[#172B3A] text-white border-[#172B3A]' : 'bg-white border-black/10 text-secondary/70'
                      }`}
                    >
                      {d}
                    </button>
                  )
                })}
              </div>
            ) : null}
            <Input
              placeholder="أو اكتب اسم المدينة / المنطقة يدوياً"
              value={manual}
              onChange={(e) => {
                setManual(e.target.value)
                setDistrict('')
              }}
            />
          </div>
        ) : null}
      </div>

      <div className="px-5 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-3 bg-white border-t border-black/5">
        <button
          type="button"
          disabled={!canContinue}
          onClick={submit}
          className={`w-full py-3.5 px-5 rounded-2xl font-extrabold text-[15px] flex items-center justify-center gap-2 transition ${
            canContinue
              ? 'bg-[#F47721] text-white shadow-md shadow-[#F47721]/30 animate-pulse hover:bg-[#e06814]'
              : 'bg-[#F47721]/45 text-white/80 cursor-not-allowed'
          }`}
        >
          <span>متابعة إلى التطبيق</span>
          <ChevronLeft size={18} />
        </button>
        <button onClick={() => navigate('/home', { replace: true })} className="w-full mt-2 text-[12px] font-bold text-secondary/45 py-2">
          التصفح بدون تحديد موقع
        </button>
      </div>
    </div>
  )
}
