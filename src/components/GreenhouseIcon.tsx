/** A sprout under a glass roof, drawn like the Lucide icons beside it. */
export function GreenhouseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 21V9.5L12 3l9 6.5V21Z" />
      <path d="M12 21v-6.5" />
      <path d="M12 15.5c0-3 1.7-4.6 5-4.6 0 3-1.8 4.6-5 4.6Z" />
      <path d="M12 17.8c0-2.4-1.5-3.7-4.4-3.7 0 2.4 1.6 3.7 4.4 3.7Z" />
    </svg>
  )
}
