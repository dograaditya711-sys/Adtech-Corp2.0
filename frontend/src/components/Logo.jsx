export default function Logo({ size = 'md', className = '' }) {
  const mark = size === 'lg' ? 'h-9 w-9 text-base' : size === 'sm' ? 'h-6 w-6 text-[11px]' : 'h-7 w-7 text-sm';
  const word = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-sm' : 'text-lg';
  return (
    <span className={`inline-flex items-center gap-2 font-bold tracking-tight whitespace-nowrap ${className}`}>
      <span className={`${mark} flex items-center justify-center rounded-lg bg-ilred text-white font-extrabold shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]`}>
        A
      </span>
      <span className={`${word} text-white`}>
        Adtech<span className="text-ilred"> Corp</span>
      </span>
    </span>
  );
}
