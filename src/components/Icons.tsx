/** Ícones em SVG (traço), para não depender de fontes de ícones. */
type P = { className?: string };
const base = (d: React.ReactNode, vb = "0 0 24 24") => function Icon({ className = "h-5 w-5" }: P) {
  return <svg viewBox={vb} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{d}</svg>;
};
export const SearchIcon = base(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const CartIcon = base(<><path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2" /><circle cx="9.5" cy="20" r="1.2" /><circle cx="17.5" cy="20" r="1.2" /></>);
export const HeartIcon = base(<path d="M12 20s-7-4.4-9.2-8.6C1.4 8.6 3.2 5 6.6 5c2 0 3.3 1.1 4.1 2.3h.6C12.1 6.1 13.4 5 15.4 5c3.4 0 5.2 3.6 3.8 6.4C17 15.6 12 20 12 20Z" />);
export const UserIcon = base(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>);
export const PinIcon = base(<><path d="M12 21s-6-5.6-6-11a6 6 0 1 1 12 0c0 5.4-6 11-6 11Z" /><circle cx="12" cy="10" r="2.2" /></>);
export const ChevronLeft = base(<path d="m15 18-6-6 6-6" />);
export const ChevronRight = base(<path d="m9 18 6-6-6-6" />);
export const ChevronDown = base(<path d="m6 9 6 6 6-6" />);
export const MenuIcon = base(<path d="M4 7h16M4 12h16M4 17h16" />);
export const StoreIcon = base(<><path d="M4 9.5V20h16V9.5" /><path d="M3 9.5 5 4h14l2 5.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" /><path d="M10 20v-5h4v5" /></>);
export const TruckIcon = base(<><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></>);
export const CardIcon = base(<><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h3" /></>);
export const PercentIcon = base(<><path d="m19 5-14 14" /><circle cx="7" cy="7" r="2.2" /><circle cx="17" cy="17" r="2.2" /></>);
export const ChatIcon = base(<path d="M4 18.5 5.3 15A7.5 7.5 0 1 1 9 18.6Z" />);
export const ShieldIcon = base(<><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6Z" /><path d="m9 12 2 2 4-4" /></>);
export const StarIcon = base(<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8Z" />);
export const InstagramIcon = base(<><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".8" fill="currentColor" /></>);
export const FacebookIcon = base(<path d="M14 8h3V4.5h-3a4 4 0 0 0-4 4V11H7.5v3.5H10V21h3.5v-6.5H16.5l.5-3.5h-3.5V8.8c0-.5.3-.8.5-.8Z" />);
export const YoutubeIcon = base(<><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="m10.5 9.5 4 2.5-4 2.5Z" fill="currentColor" /></>);
export const TiktokIcon = base(<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.5 2.5 2.3 4 5 4.2" />);
export const WhatsappIcon = base(<><path d="M4 20.5 5.3 16.6A8.5 8.5 0 1 1 8.4 19.5Z" /><path d="M9 8.5c0 3.5 2.8 6.5 6.5 6.5l1-1.6-2-1-1 .9c-1-.5-2-1.5-2.4-2.4l.9-1-1-2Z" /></>);
