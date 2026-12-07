import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import Logo from '../components/Logo'

export default function Splash() {
  const navigate = useNavigate()
  const { city } = useApp()

  useEffect(() => {
    const t = setTimeout(() => {
      navigate(city ? '/home' : '/location', { replace: true })
    }, 2200)
    return () => clearTimeout(t)
  }, [navigate, city])

  return (
    <div className="h-full min-h-[100dvh] relative overflow-hidden bg-white flex flex-col items-center justify-center px-8">
      <style>{`
        @keyframes khDotBlink {
          0%, 100% { transform: scale(0.75); opacity: 0.35; }
          50% { transform: scale(1.25); opacity: 1; }
        }
      `}</style>

      <div
        className="absolute -top-28 -left-24 w-72 h-72 rounded-full opacity-90"
        style={{ background: 'radial-gradient(circle at 30% 30%, #F47721 0%, #ffb27a 60%, transparent 72%)' }}
      />
      <div
        className="absolute -bottom-32 -right-20 w-80 h-80 rounded-full opacity-95"
        style={{ background: 'radial-gradient(circle at 60% 40%, #172B3A 0%, #2b4a61 55%, transparent 70%)' }}
      />
      <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #172B3A 0 2px, transparent 2px 14px)' }} />

      <div className="relative flex flex-col items-center text-center">
        <div className="w-32 h-32 rounded-[32px] bg-white shadow-md border border-black/5 flex items-center justify-center p-3">
          <Logo className="w-full h-full object-contain" alt="خدمتي" />
        </div>

        <h1 className="mt-7 text-4xl font-extrabold kh-text-grad tracking-tight anim-fade-up" style={{ animationDelay: '0.12s' }}>
          خِدمتي
        </h1>

        <p className="mt-2 text-[15px] font-bold text-[#F47721] anim-fade-up" style={{ animationDelay: '0.24s' }}>
          كل ما تحتاجه… في مكان واحد
        </p>

        <div className="mt-8 flex items-center justify-center gap-3.5 anim-fade-up" style={{ animationDelay: '0.36s' }}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="inline-block h-3.5 w-3.5 rounded-full bg-[#F47721]"
              style={{ animation: `khDotBlink 1.05s ease-in-out ${i * 0.22}s infinite` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
