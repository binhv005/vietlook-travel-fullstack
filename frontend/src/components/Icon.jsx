import {
  ArrowRight,
  Award,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  CreditCard,
  Globe,
  Handshake,
  Headphones,
  Heart,
  Home,
  IdCard,
  Link2,
  Mail,
  Map,
  MapPin,
  Menu,
  MessageCircle,
  PenLine,
  Phone,
  Plane,
  PlaneLanding,
  Play,
  Quote,
  Route,
  Search,
  Send,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Stamp,
  Star,
  Users,
  Wallet,
  X,
} from 'lucide-react'

const LUCIDE_ICONS = {
  arrow: ArrowRight,
  chevL: ChevronLeft,
  chevR: ChevronRight,
  chevD: ChevronDown,
  phone: Phone,
  mail: Mail,
  pin: MapPin,
  check: Check,
  search: Search,
  globe: Globe,
  menu: Menu,
  close: X,
  clock: Clock,
  map: Map,
  car: Car,
  passport: IdCard,
  users: Users,
  wallet: Wallet,
  star: Star,
  shield: Shield,
  headset: Headphones,
  handshake: Handshake,
  chat: MessageCircle,
  send: Send,
  route: Route,
  card: CreditCard,
  plane: Plane,
  play: Play,
  pen: PenLine,
  sliders: SlidersHorizontal,
  quote: Quote,
  link: Link2,
  calendar: Calendar,
  circleCheck: CheckCircle2,
  directions: Compass,
  stamp: Stamp,
  planeLanding: PlaneLanding,
  shieldAlert: ShieldAlert,
  heart: Heart,
  home: Home,
  badge: Award,
}

export default function Icon({ name, size = 20, stroke = 1.8, className, filled = false }) {
  if (name === 'facebook') {
    return (
      <svg
        className={className}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={filled ? 'currentColor' : 'none'}
        stroke={filled ? 'none' : 'currentColor'}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v7h4v-7h3l1-4h-4V8.5c0-.3.2-.5.5-.5z" />
      </svg>
    )
  }

  const LucideComponent = LUCIDE_ICONS[name]
  if (!LucideComponent) return null

  return (
    <LucideComponent
      className={className}
      size={size}
      strokeWidth={stroke}
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      aria-hidden="true"
    />
  )
}

export function Stars({ n = 5, size = 14 }) {
  return (
    <span className="inline-flex gap-0.5 text-[#f6b01e]" aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: n }, (_, i) => (
        <Icon key={i} name="star" size={size} filled />
      ))}
    </span>
  )
}

export function BrandIcon({ id, size = 22 }) {
  if (id === 'google')
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
    )
  if (id === 'tripadvisor')
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="12" fill="#34E0A1" />
        <circle cx="7.6" cy="13" r="3.2" fill="#fff" />
        <circle cx="16.4" cy="13" r="3.2" fill="#fff" />
        <circle cx="7.6" cy="13" r="1.4" fill="#000" />
        <circle cx="16.4" cy="13" r="1.4" fill="#000" />
        <path d="M4.5 9.2c4.3-2.3 10.7-2.3 15 0" stroke="#000" strokeWidth="1.3" fill="none" />
      </svg>
    )
  return null
}
