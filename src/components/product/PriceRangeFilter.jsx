import { useApp } from "../../context/AppContext";

function formatPrice(value) {
  const num = Number(value) || 0;
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
}

export default function PriceRangeFilter({
  minBound,
  maxBound,
  value,
  onChange,
  onReset,
  isActive,
  resultCount,
}) {
  const { bsPrice } = useApp();

  if (!Number.isFinite(minBound) || !Number.isFinite(maxBound) || maxBound <= minBound) {
    return null;
  }

  const [currentMin, currentMax] = value;
  const span = maxBound - minBound;
  const step = span <= 20 ? 0.5 : 1;

  const minPercent = Math.max(0, Math.min(100, ((currentMin - minBound) / span) * 100));
  const maxPercent = Math.max(0, Math.min(100, ((currentMax - minBound) / span) * 100));

  const minOnTop = currentMin > maxBound - span * 0.15;

  const handleMinChange = (e) => {
    const nextMin = Math.min(Number(e.target.value), currentMax);
    onChange([nextMin, currentMax]);
  };

  const handleMaxChange = (e) => {
    const nextMax = Math.max(Number(e.target.value), currentMin);
    onChange([currentMin, nextMax]);
  };

  // Chips rápidos de presupuesto ajustados dinámicamente al catálogo
  const presets = [];
  if (minBound < 5 && maxBound > 5) {
    presets.push({ label: "Hasta $5", range: [minBound, Math.min(5, maxBound)] });
  }
  if (minBound < 15 && maxBound > 5) {
    presets.push({ label: "$5 – $15", range: [Math.max(5, minBound), Math.min(15, maxBound)] });
  }
  if (minBound < 30 && maxBound > 15) {
    presets.push({ label: "$15 – $30", range: [Math.max(15, minBound), Math.min(30, maxBound)] });
  }
  if (maxBound > 30) {
    presets.push({ label: "+$30", range: [Math.max(30, minBound), maxBound] });
  }

  return (
    <div
      className={`relative rounded-[2rem] p-[1.5px] transition-all duration-300 ${
        isActive
          ? "bg-gradient-to-r from-rose-400 via-pink-500 to-purple-500 shadow-[0_14px_32px_-8px_rgba(236,72,153,0.35)]"
          : "bg-gradient-to-r from-pink-200/80 via-purple-200/60 to-pink-200/80 shadow-[0_10px_28px_-8px_rgba(236,72,153,0.16)]"
      }`}
    >
      <div className="relative rounded-[calc(2rem-1.5px)] bg-gradient-to-br from-white via-rose-50/40 to-purple-50/45 backdrop-blur-xl px-4 py-3.5 overflow-hidden">
        {/* Brillo decorativo suave en la esquina */}
        <div className="pointer-events-none -top-10 -right-10 absolute w-28 h-28 rounded-full bg-pink-300/20 blur-2xl" />

        {/* Cabecera */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-pink-50 via-rose-50 to-purple-100 border border-pink-200/70 flex items-center justify-center shadow-inner flex-shrink-0 text-pink-600">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
                aria-hidden="true"
              >
                <line x1="4" y1="7" x2="20" y2="7" />
                <circle cx="9" cy="7" r="2.2" fill="currentColor" stroke="none" />
                <line x1="4" y1="17" x2="20" y2="17" />
                <circle cx="15" cy="17" r="2.2" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <div className="min-w-0">
              <span className="block text-[8px] font-black uppercase tracking-[0.22em] text-pink-500 leading-none">
                Tu Presupuesto
              </span>
              <span className="block text-xs font-black uppercase tracking-wider text-gray-900 leading-tight mt-0.5 truncate">
                Rango de Precio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={`text-[11px] font-black px-2.5 py-1 rounded-full transition-all ${
                isActive
                  ? "bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-600 text-white shadow-md shadow-pink-500/25 border border-white/40"
                  : "bg-white/90 text-pink-600 border border-pink-200/80 shadow-sm"
              }`}
            >
              ${formatPrice(currentMin)} — ${formatPrice(currentMax)}
            </span>
            {isActive && (
              <button
                type="button"
                onClick={onReset}
                className="text-[10px] font-black text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 px-2.5 py-1 rounded-full transition-all active:scale-95"
                aria-label="Limpiar rango de precio"
              >
                ✕ Limpiar
              </button>
            )}
          </div>
        </div>

        {/* Deslizador doble estilo boutique */}
        <div className="relative z-10 h-9 flex items-center mt-2.5 mb-1 touch-none">
          <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-pink-100/70 via-rose-100/50 to-purple-100/70 shadow-inner border border-pink-100/80" />
          <div
            className="absolute h-2.5 rounded-full pointer-events-none bg-gradient-to-r from-rose-500 via-pink-500 to-purple-500 shadow-[0_2px_10px_rgba(236,72,153,0.45)]"
            style={{
              left: `${minPercent}%`,
              right: `${100 - maxPercent}%`,
            }}
          />
          <input
            type="range"
            min={minBound}
            max={maxBound}
            step={step}
            value={currentMin}
            onChange={handleMinChange}
            aria-label="Precio mínimo"
            className={`dual-range-input absolute inset-0 w-full h-full m-0 ${
              minOnTop ? "z-30" : "z-20"
            }`}
          />
          <input
            type="range"
            min={minBound}
            max={maxBound}
            step={step}
            value={currentMax}
            onChange={handleMaxChange}
            aria-label="Precio máximo"
            className="dual-range-input absolute inset-0 w-full h-full m-0 z-20"
          />
        </div>

        {/* Chips rápidos de presupuesto */}
        {presets.length > 0 && (
          <div className="relative z-10 flex items-center gap-1.5 flex-wrap mt-2">
            {presets.map((preset) => {
              const selected =
                Math.abs(currentMin - preset.range[0]) < 0.01 &&
                Math.abs(currentMax - preset.range[1]) < 0.01;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => (selected ? onReset() : onChange(preset.range))}
                  className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border transition-all active:scale-95 ${
                    selected
                      ? "bg-gradient-to-r from-rose-500 to-pink-500 text-white border-transparent shadow-sm shadow-pink-500/25"
                      : "bg-white/85 text-gray-600 border-pink-100/90 hover:border-pink-300 hover:text-pink-600"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Pie con referencia en Bs. y conteo de piezas */}
        <div className="relative z-10 flex items-center justify-between gap-2 text-[10px] mt-2.5 pt-2 border-t border-pink-100/60">
          <span className="font-bold text-gray-400 truncate">
            Bs. {bsPrice(currentMin)} — Bs. {bsPrice(currentMax)}
          </span>
          {isActive && typeof resultCount === "number" ? (
            <span className="bg-pink-50 text-pink-600 border border-pink-200/70 px-2.5 py-0.5 rounded-full font-black text-[9px] uppercase tracking-wider flex-shrink-0">
              {resultCount} {resultCount === 1 ? "pieza" : "piezas"}
            </span>
          ) : (
            <span className="text-[9px] font-bold uppercase tracking-wider text-pink-400/80 flex-shrink-0">
              Desliza o elige un rango
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
