import { LOGO_URL } from '../api'

/** شعار «خدمتي» — الصورة الأصلية كما كانت. */
export default function Logo({ className = '', alt = 'خدمتي', style }) {
  return <img src={LOGO_URL} alt={alt} style={style} className={className} />
}
