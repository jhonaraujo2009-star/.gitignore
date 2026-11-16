export default function DollarDealsRow({ activeFilter, onFilter }) {
  const isDollar1 = activeFilter === "dollar1";
  const isDollar2 = activeFilter === "dollar2";

  return (
    <div className="px-4 mt-2 mb-4">
      <div className="grid grid-cols-2 gap-3">
        {/* BLOQUE IZQUIERDO: TODO A $1 */}
        <button
          type="button"
          onClick={() => onFilter("dollar1")}
          aria-pressed={isDollar1}
          className={`group relative rounded-3xl p-4 text-left overflow-hidden transition-all duration-300 active:scale-95 border border-white/40 bg-gradient-to-br from-rose-500 via-pink-500 to-fuchsia-600 text-white shadow-[0_12px_28px_-6px_rgba(236,72,153,0.65)] hover:shadow-[0_16px_34px_-4px_rgba(236,72,153,0.85)] ${
            isDollar1 ? "ring-4 ring-pink-300 ring-offset-2 scale-[1.02]" : ""
          }`}
        >
          {/* Destello luminoso diagonal animado */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-shine" />

          {/* Brillo decorativo esquina superior */}
          <div className="pointer-events-none -top-6 -right-6 absolute w-20 h-20 rounded-full bg-yellow-300/30 blur-xl" />

          <div className="relative z-10 flex flex-col justify-between gap-2">
            <span className="inline-flex items-center self-start gap-1 px-2 py-0.5 rounded-full bg-white/25 backdrop-blur-md text-[8px] font-black uppercase tracking-widest text-white border border-white/30">
              🔥 Súper Oferta
            </span>

            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-pink-100 leading-none">
                Todo a
              </span>
              <span className="text-3xl font-black tracking-tighter text-yellow-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)] leading-none">
                $1
              </span>
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-white/20">
              <span className="text-[9px] font-bold text-white/95 uppercase tracking-wider">
                {isDollar1 ? "✓ Viendo $1" : "¡Aprovecha!"}
              </span>
              <span className="text-xs font-black transform group-hover:translate-x-1 transition-transform">
                →
              </span>
            </div>
          </div>
        </button>

        {/* BLOQUE DERECHO: TODO A $2 */}
        <button
          type="button"
          onClick={() => onFilter("dollar2")}
          aria-pressed={isDollar2}
          className={`group relative rounded-3xl p-4 text-left overflow-hidden transition-all duration-300 active:scale-95 border border-white/40 bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 text-white shadow-[0_12px_28px_-6px_rgba(124,58,237,0.65)] hover:shadow-[0_16px_34px_-4px_rgba(124,58,237,0.85)] ${
            isDollar2 ? "ring-4 ring-violet-300 ring-offset-2 scale-[1.02]" : ""
          }`}
        >
          {/* Destello luminoso diagonal animado */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-shine"
            style={{ animationDelay: "1.4s" }}
          />

          {/* Brillo decorativo esquina superior */}
          <div className="pointer-events-none -top-6 -right-6 absolute w-20 h-20 rounded-full bg-cyan-300/30 blur-xl" />

          <div className="relative z-10 flex flex-col justify-between gap-2">
            <span className="inline-flex items-center self-start gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-gray-950 text-[8px] font-black uppercase tracking-widest shadow-sm">
              ⚡ Imperdible
            </span>

            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-purple-100 leading-none">
                Todo a
              </span>
              <span className="text-3xl font-black tracking-tighter text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)] leading-none">
                $2
              </span>
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-white/20">
              <span className="text-[9px] font-bold text-white/95 uppercase tracking-wider">
                {isDollar2 ? "✓ Viendo $2" : "Ver ofertas"}
              </span>
              <span className="text-xs font-black transform group-hover:translate-x-1 transition-transform">
                →
              </span>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
