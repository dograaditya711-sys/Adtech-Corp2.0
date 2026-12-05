// Color of each preset (solid circle). Split circle for invert.
export const COLOR_DOTS = {
  none: '#e5e7eb',
  warm: '#f59e0b',
  cool: '#38bdf8',
  vintage: '#b45309',
  bw: '#6b7280',
  vivid: '#ec4899',
  fade: '#d6c7b0',
  drama: '#1e3a8a',
  invert: 'conic-gradient(#000 0 50%, #fff 50% 100%)',
};

// Gol color circle. color = CSS background (solid color ya gradient)
export default function Swatch({ color = '#e5e7eb', size = 56, active, label, dark, onClick }) {
  const ring = active
    ? 'ring-2 ring-red-500 ring-offset-2'
    : dark ? 'ring-1 ring-white/20' : 'ring-1 ring-gray-300';

  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1.5 text-xs">
      <span
        style={{ width: size, height: size, background: color }}
        className={`block rounded-full shadow-sm ${ring} ${dark ? 'ring-offset-[#1f2024]' : 'ring-offset-white'}`}
      />
      <span className={active
        ? 'font-bold text-red-500'
        : dark ? 'text-gray-300' : 'text-gray-600'}>
        {label}
      </span>
    </button>
  );
}