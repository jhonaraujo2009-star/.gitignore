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

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm leading-none">💲</span>
          <span className="text-[11px] font-black uppercase tracking-wider text-gray-800 truncate">
            Rango de Precio
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span
            className="text-[11px] font-black px-2.5 py-1 rounded-full border"
            style={
              isActive
                ? {
                    color: "var(--primary)",
                    borderColor: "var(--primary)",
                    backgroundColor: "rgba(236, 72, 153, 0.08)",
                  }
                : {
                    color: "#1f2937",
                    borderColor: "#e5e7eb",
                    backgroundColor: "#f9fafb",
                  }
            }
          >
            ${formatPrice(currentMin)} — ${formatPrice(currentMax)}
          </span>
          {isActive && (
            <button
              type="button"
              onClick={onReset}
              className="text-[10px] font-black text-gray-500 hover:text-red-500 bg-gray-100 hover:bg-red-50 px-2 py-1 rounded-full transition-colors active:scale-95"
              aria-label="Limpiar rango de precio"
            >
              ✕ Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Deslizador doble estilo Amazon */}
      <div className="relative h-8 flex items-center mt-2 mb-1 touch-none">
        <div className="h-2 w-full rounded-full bg-gray-100" />
        <div
          className="absolute h-2 rounded-full pointer-events-none"
          style={{
            left: `${minPercent}%`,
            right: `${100 - maxPercent}%`,
            background: "var(--primary)",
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

      <div className="flex items-center justify-between text-[10px] font-bold text-gray-400">
        <span>Mín: ${formatPrice(minBound)}</span>
        {isActive && typeof resultCount === "number" ? (
          <span className="font-black" style={{ color: "var(--primary)" }}>
            {resultCount} {resultCount === 1 ? "producto" : "productos"} en este rango
          </span>
        ) : (
          <span className="text-[9px] uppercase tracking-wider text-gray-300">
            Desliza para filtrar
          </span>
        )}
        <span>Máx: ${formatPrice(maxBound)}</span>
      </div>
    </div>
  );
}
