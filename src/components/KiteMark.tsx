export const KiteMark = ({ className = "h-7 w-7" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path d="M12 2 20 10 12 18 4 10Z" fill="#FFC83D" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M12 2v16M4 10h16" stroke="currentColor" strokeWidth="1.2" />
    <path d="M12 18c0 2.2 3 2.2 3 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
