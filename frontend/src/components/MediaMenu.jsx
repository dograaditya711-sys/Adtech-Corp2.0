import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown, Sparkles, Image as ImageIcon, Video, Music, Crop, Maximize2,
  SlidersHorizontal, Palette, Type, Scissors, RotateCw, Gauge, Waves, Volume2, Layers, ArrowRight,
} from 'lucide-react';

const GROUPS = [
  {
    id: 'image', label: 'Image', icon: ImageIcon, base: '/image-editor',
    color: 'from-rose-500 to-orange-400',
    items: [
      { name: 'Crop & Rotate', tab: 'crop', icon: Crop, desc: 'Crop, rotate, flip' },
      { name: 'Resize', tab: 'resize', icon: Maximize2, desc: 'Size badlo' },
      { name: 'Adjust', tab: 'adjust', icon: SlidersHorizontal, desc: 'Brightness, contrast' },
      { name: 'Color grading', tab: 'color', icon: Palette, desc: 'Filters and presets' },
      { name: 'Add text', tab: 'text', icon: Type, desc: 'Text overlay' },
      { name: 'Effects', tab: 'effects', icon: Sparkles, desc: 'Blur, grain, vignette' },
    ],
  },
  {
    id: 'video', label: 'Video', icon: Video, base: '/video-editor',
    color: 'from-yellow-400 to-amber-500',
    items: [
      { name: 'Trim & Split', tab: 'trim', icon: Scissors, desc: 'Cut, split, join' },
      { name: 'Transform', tab: 'transform', icon: RotateCw, desc: 'Rotate, flip, mute' },
      { name: 'Adjust & Color', tab: 'adjust', icon: Palette, desc: 'Color presets' },
      { name: 'Speed', tab: 'speed', icon: Gauge, desc: '0.5x to 2x' },
    ],
  },
  {
    id: 'audio', label: 'Audio', icon: Music, base: '/audio-editor',
    color: 'from-emerald-500 to-teal-400',
    items: [
      { name: 'Trim', tab: 'trim', icon: Scissors, desc: 'Start and end' },
      { name: 'Split', tab: 'split', icon: Waves, desc: 'Split into parts' },
      { name: 'Volume & Fade', tab: 'volume', icon: Volume2, desc: 'Gain, fade in/out' },
      { name: 'Effects', tab: 'effects', icon: Layers, desc: 'Reverse, echo' },
    ],
  },
];

export default function MediaMenu() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('image');
  const ref = useRef(null);
  const group = GROUPS.find((g) => g.id === active);

  // Close on outside click or Escape
  useEffect(() => {
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 transition-all duration-300 ${
          open ? 'bg-ilred text-white shadow-md' : 'text-gray-600 hover:text-ilred'
        }`}>
        <Sparkles size={15} />
        MEDIA TOOLS
        <ChevronDown size={14} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>

      <div
        className={`absolute right-0 top-full mt-3 w-[440px] origin-top-right rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-black/5 transition-all duration-300 ${
          open ? 'visible translate-y-0 scale-100 opacity-100' : 'invisible -translate-y-2 scale-95 opacity-0'
        }`}>
        {/* Image / Video / Audio buttons */}
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-gray-100 p-1">
          {GROUPS.map((g) => {
            const Icon = g.icon;
            const on = g.id === active;
            return (
              <button key={g.id} onClick={() => setActive(g.id)}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all duration-300 ${
                  on ? `bg-gradient-to-r ${g.color} text-white shadow` : 'text-gray-600 hover:bg-white'
                }`}>
                <Icon size={16} /> {g.label}
              </button>
            );
          })}
        </div>

        {/* Tools in the selected group (the animation replays when the key changes) */}
        <div key={group.id} className="mt-4 grid grid-cols-2 gap-2">
          {group.items.map((it, i) => {
            const I = it.icon;
            return (
              <Link key={it.name} to={`${group.base}?tab=${it.tab}`} onClick={() => setOpen(false)}
                style={{ animationDelay: `${i * 60}ms` }}
                className="animate-fadeUp group flex items-start gap-3 rounded-xl border border-gray-100 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-transparent hover:shadow-lg">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${group.color} text-white`}>
                  <I size={17} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-gray-800 group-hover:text-ilred">{it.name}</span>
                  <span className="block text-xs text-gray-500">{it.desc}</span>
                </span>
              </Link>
            );
          })}
        </div>

        <Link to={group.base} onClick={() => setOpen(false)}
          className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-gray-50 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100">
          {group.label} editor kholo <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}