import { useApp, normalizeQuickButtons } from "../../context/AppContext";

export default function QuickButtons({ onFilter, activeFilter = "all", layout = "column" }) {
  const { settings } = useApp();
  const buttons = normalizeQuickButtons(settings?.quickButtons);

  if (layout === "bar") {
    return (
      <div className="grid grid-cols-4 gap-2 px-4 pt-3 pb-2">
        {buttons.map((btn) => {
          const isActive = activeFilter === btn.filter;
          return (
            <button
              key={btn.id}
              onClick={() => onFilter(btn.filter)}
              className={`group relative flex flex-col items-center justify-center gap-1 rounded-2xl py-2.5 px-1.5 border transition-all duration-300 active:scale-95 overflow-hidden ${
                isActive
                  ? "bg-pink-50 border-pink-300 shadow-md ring-1 ring-pink-300"
                  : "bg-white/90 border-gray-100 shadow-sm hover:border-pink-200 hover:bg-pink-50/40"
              }`}
            >
              <span className="text-xl leading-none transform group-hover:-translate-y-0.5 transition-transform">
                {btn.icon}
              </span>
              <span
                className={`text-[9px] font-black tracking-wider text-center uppercase truncate w-full ${
                  isActive ? "text-pink-600" : "text-gray-800"
                }`}
              >
                {btn.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  // Diseño en columna vertical (a la derecha del Logo, uno debajo de otro)
  return (
    <div className="flex flex-col gap-2 w-full">
      {buttons.map((btn) => {
        const isActive = activeFilter === btn.filter;
        return (
          <button
            key={btn.id}
            onClick={() => onFilter(btn.filter)}
            className={`group relative flex items-center gap-2.5 w-full px-3 py-2.5 rounded-2xl border backdrop-blur-xl transition-all duration-300 active:scale-95 overflow-hidden text-left ${
              isActive
                ? "bg-gradient-to-r from-pink-50/95 via-white to-purple-50/90 border-pink-300 shadow-[0_8px_22px_rgba(236,72,153,0.18)]"
                : "bg-white/90 border-gray-100 shadow-[0_6px_18px_rgba(0,0,0,0.05)] hover:border-pink-200 hover:shadow-[0_10px_24px_rgba(236,72,153,0.14)]"
            }`}
          >
            {/* Resplandor sutil al pasar el cursor */}
            <div className="absolute inset-0 bg-gradient-to-r from-pink-50/70 to-purple-50/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

            {/* Icono izquierdo */}
            <span
              className={`relative z-10 w-8 h-8 rounded-xl flex items-center justify-center text-lg flex-shrink-0 shadow-inner transition-transform duration-300 group-hover:scale-110 ${
                isActive ? "bg-white shadow-sm" : "bg-gradient-to-br from-pink-50 to-purple-50"
              }`}
            >
              {btn.icon}
            </span>

            {/* Nombre de sección */}
            <span
              className={`relative z-10 text-[10px] font-black tracking-[0.1em] uppercase leading-tight truncate flex-1 ${
                isActive ? "text-pink-600" : "text-gray-800"
              }`}
            >
              {btn.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
