export const CATEGORIES = [
  { id: 'food', name: 'المواد الغذائية', icon: 'Basket', tint: '#F47721' },
  { id: 'electronics', name: 'الإلكترونيات', icon: 'Smartphone', tint: '#2E6BE6' },
  { id: 'fashion', name: 'الملابس والأزياء', icon: 'Shirt', tint: '#C2387A' },
  { id: 'home', name: 'المنزل والأثاث', icon: 'Sofa', tint: '#8A5A2B' },
  { id: 'appliances', name: 'الأجهزة الكهربائية', icon: 'Plug', tint: '#0F8B8D' },
  { id: 'auto', name: 'قطع غيار السيارات', icon: 'Car', tint: '#3B4A5A' },
  { id: 'health', name: 'الصيدليات والمنتجات الصحية', icon: 'Pill', tint: '#20A477' },
  { id: 'restaurants', name: 'المطاعم والأطعمة', icon: 'UtensilsCrossed', tint: '#D9482B' },
  { id: 'building', name: 'مواد البناء', icon: 'HardHat', tint: '#96702C' },
  { id: 'tools', name: 'الأدوات المنزلية', icon: 'Wrench', tint: '#5B6B7B' },
  { id: 'gifts', name: 'الهدايا والألعاب', icon: 'Gift', tint: '#7B4BE0' },
  { id: 'stationery', name: 'القرطاسية والدراسة', icon: 'BookOpen', tint: '#1F7A8C' },
  { id: 'other', name: 'منتجات أخرى', icon: 'Package', tint: '#6B7280' },
]

export function categoryName(id) {
  const c = CATEGORIES.find((x) => x.id === id)
  return c ? c.name : 'منتجات أخرى'
}

export const ORDER_STATUS = [
  { id: 'pending', label: 'بانتظار موافقة التاجر', color: '#B45309', bg: '#FEF3C7' },
  { id: 'accepted', label: 'وافق التاجر', color: '#1D4ED8', bg: '#DBEAFE' },
  { id: 'preparing', label: 'جاري تجهيز الطلب', color: '#B45309', bg: '#FEF3C7' },
  { id: 'ready', label: 'جاهز للاستلام', color: '#7C3AED', bg: '#EDE9FE' },
  { id: 'delivering', label: 'الطلب في الطريق', color: '#0E7490', bg: '#CFFAFE' },
  { id: 'delivered', label: 'تم التسليم', color: '#15803D', bg: '#DCFCE7' },
  { id: 'rejected', label: 'مرفوض', color: '#B91C1C', bg: '#FEE2E2' },
  { id: 'cancelled', label: 'ملغي', color: '#4B5563', bg: '#F3F4F6' },
]

export function statusInfo(id) {
  return ORDER_STATUS.find((s) => s.id === id) || ORDER_STATUS[0]
}

export const PAYMENT_METHODS = [
  { id: 'cod', name: 'الدفع عند الاستلام', note: 'تدفع نقداً للمندوب عند وصول الطلب', icon: 'Banknote' },
  { id: 'transfer', name: 'تحويل بنكي / محفظة', note: 'تحويل إلى حساب التاجر ثم إرفاق إثبات التحويل', icon: 'Landmark' },
]

export const PAYMENT_STATUS = {
  unpaid: { label: 'لم يتم الدفع', color: '#B45309', bg: '#FEF3C7' },
  proof_sent: { label: 'إثبات التحويل قيد المراجعة', color: '#1D4ED8', bg: '#DBEAFE' },
  paid: { label: 'تم تأكيد الدفع', color: '#15803D', bg: '#DCFCE7' },
}

export const ORDER_FLOW = ['pending', 'accepted', 'preparing', 'ready', 'delivering', 'delivered']
