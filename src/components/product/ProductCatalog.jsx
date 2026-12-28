import { useState, useEffect, useMemo } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../config/firebase";
import { getProductPricing } from "../../utils/pricingUtils";
import { getThumbUrl, handleThumbError } from "../../utils/imageUrl";
import ProductCard from "./ProductCard";
import PriceRangeFilter from "./PriceRangeFilter";

function getProductStock(p) {
  return p.variants?.length
    ? p.variants.reduce((sum, v) => sum + (v.stock || 0), 0)
    : (p.totalStock ?? 0);
}

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function ProductCatalog({ activeFilter, onProductClick, onFilter }) {
  const [sessions, setSessions] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(8);
  const [randomSeed, setRandomSeed] = useState(0);
  const [priceRange, setPriceRange] = useState(null);

  // 🌟 RELOJ INVISIBLE PARA OFERTAS
  const [liveTime, setLiveTime] = useState(Date.now());

  // Resetea el conteo visible al cambiar de filtro
  useEffect(() => {
    setVisibleCount(activeFilter === "random" ? 12 : 8);
    if (activeFilter === "dollar1" || activeFilter === "dollar2") {
      setPriceRange(null);
    }
  }, [activeFilter]);

  // Actualiza el tiempo en vivo solo si estamos en la pestaña de ofertas
  useEffect(() => {
    if (activeFilter === "ofertas") {
      const interval = setInterval(() => setLiveTime(Date.now()), 1000);
      return () => clearInterval(interval);
    }
  }, [activeFilter]);

  // Carga las sesiones y productos de Firebase
  useEffect(() => {
    const unsubSessions = onSnapshot(
      query(collection(db, "sessions"), where("hidden", "==", false)),
      (snap) => {
        const sorted = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
        setSessions(sorted);
      }
    );

    const unsubProducts = onSnapshot(collection(db, "products"), (snap) => {
      const rawProducts = snap.docs.map((d) => {
        const data = d.data();
        const createdAtMs = data.createdAt?.toMillis() || Date.now();

        // 🌟 DETECTIVE DE OFERTAS: Calcula el final de la oferta automáticamente
        let endTime = 0;
        if (data.offerEndsAt) {
          endTime = data.offerEndsAt?.toMillis ? data.offerEndsAt.toMillis() : new Date(data.offerEndsAt).getTime();
          if (endTime < 100000) endTime = createdAtMs + (endTime * 60 * 60 * 1000);
        } else if (data.horas || data.hours || data.duracion) {
          endTime = createdAtMs + (Number(data.horas || data.hours || data.duracion) * 60 * 60 * 1000);
        }

        return {
          id: d.id,
          ...data,
          createdAtMs,
          parsedOfferEndsAt: endTime,
        };
      });
      setProducts(rawProducts);
      setLoading(false);
    });

    return () => {
      unsubSessions();
      unsubProducts();
    };
  }, []);

  // Lista aleatoria memorizada (disponibles primero, se reordena solo al presionar el botón)
  const shuffledProducts = useMemo(() => {
    const inStock = products.filter((p) => getProductStock(p) > 0);
    const soldOut = products.filter((p) => getProductStock(p) <= 0);
    return [...shuffleArray(inStock), ...shuffleArray(soldOut)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, randomSeed]);

  // Límites dinámicos de precio según todo el catálogo
  const [minCatalogPrice, maxCatalogPrice] = useMemo(() => {
    const prices = products
      .map((p) => getProductPricing(p).finalPrice)
      .filter((n) => Number.isFinite(n) && n >= 0);
    if (prices.length === 0) return [0, 0];
    return [Math.floor(Math.min(...prices)), Math.ceil(Math.max(...prices))];
  }, [products]);

  const effectiveRange = priceRange
    ? [
        Math.max(minCatalogPrice, Math.min(priceRange[0], maxCatalogPrice)),
        Math.min(maxCatalogPrice, Math.max(priceRange[1], minCatalogPrice)),
      ]
    : [minCatalogPrice, maxCatalogPrice];

  const isPriceFilterActive =
    maxCatalogPrice > minCatalogPrice &&
    (effectiveRange[0] > minCatalogPrice || effectiveRange[1] < maxCatalogPrice);

  const handlePriceChange = (newRange) => {
    if (newRange[0] <= minCatalogPrice && newRange[1] >= maxCatalogPrice) {
      setPriceRange(null);
    } else {
      setPriceRange(newRange);
    }
    setVisibleCount(12);
  };

  const triggerRandomView = () => {
    setRandomSeed((s) => s + 1);
    setVisibleCount(12);
    if (activeFilter !== "random") {
      onFilter("random");
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // 🌟 PANTALLAS DE CARGA ELEGANTES (SKELETONS VIP) 🌟
  if (loading) {
    return (
      <div className="px-4 pb-24 pt-12 animate-in fade-in duration-500">
        <div className="flex flex-col items-center mb-12 opacity-60">
          <div className="h-6 w-48 bg-pink-100/50 rounded-full animate-pulse mb-4"></div>
          <div className="h-3 w-24 bg-gray-100 rounded-full animate-pulse"></div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-12">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="w-full flex flex-col gap-3">
              <div className="w-full aspect-[4/5] bg-gray-100 rounded-[2.5rem] animate-pulse relative overflow-hidden">
                <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent"></div>
              </div>
              <div className="h-4 w-3/4 bg-gray-100 rounded-full animate-pulse ml-2 mt-2"></div>
              <div className="h-5 w-1/2 bg-pink-50 rounded-full animate-pulse ml-2 mt-1"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  let baseFiltered = [];
  const isHomeAll = !activeFilter || activeFilter === "all";
  const isTopTen = activeFilter === "top";
  const isNewArrivals = activeFilter === "new";
  const isOfertas = activeFilter === "ofertas";
  const isWishlist = activeFilter === "wishlist";
  const isDollarOne = activeFilter === "dollar1";
  const isDollarTwo = activeFilter === "dollar2";
  const isRandomAll = activeFilter === "random";

  if (isDollarOne) {
    // Solo artículos cuyo precio final actual es exactamente $1
    baseFiltered = products
      .filter((p) => Math.abs(getProductPricing(p).finalPrice - 1) < 0.001)
      .sort((a, b) => (getProductStock(b) > 0 ? 1 : 0) - (getProductStock(a) > 0 ? 1 : 0));
  } else if (isDollarTwo) {
    // Solo artículos cuyo precio final actual es exactamente $2
    baseFiltered = products
      .filter((p) => Math.abs(getProductPricing(p).finalPrice - 2) < 0.001)
      .sort((a, b) => (getProductStock(b) > 0 ? 1 : 0) - (getProductStock(a) > 0 ? 1 : 0));
  } else if (isTopTen) {
    // Solo productos con ventas reales
    baseFiltered = [...products]
      .filter((p) => (p.salesCount || 0) > 0)
      .sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0))
      .slice(0, 10);
  } else if (isNewArrivals) {
    // Productos de la última semana o marcados como nuevos
    const unaSemanaAtras = Date.now() - 7 * 24 * 60 * 60 * 1000;
    baseFiltered = products
      .filter((p) => p.createdAtMs >= unaSemanaAtras || p.isNew)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } else if (isOfertas) {
    // 🌟 NUEVA CALCULADORA DE OFERTAS 🌟
    baseFiltered = products
      .filter((p) => {
        const pOld = Number(p.oldPrice) || 0;
        const pPrice = Number(p.price) || 0;
        const pExtra = Number(p.discount) || Number(p.offerDiscount) || 0;
        const isFlashOffer = Boolean(p.parsedOfferEndsAt && p.parsedOfferEndsAt > liveTime);
        const isExtraActive = pExtra > 0 && (!p.parsedOfferEndsAt || isFlashOffer);
        const finalPrice = isExtraActive ? pPrice - pPrice * (pExtra / 100) : pPrice;

        const hasDiscount = pOld > finalPrice || isExtraActive;

        return hasDiscount || isFlashOffer;
      })
      .sort((a, b) => {
        const aOld = Number(a.oldPrice) || Number(a.price);
        const aPrice = Number(a.price) || 0;
        const aExtra = Number(a.discount) || Number(a.offerDiscount) || 0;
        const aExtraActive = aExtra > 0 && (!a.parsedOfferEndsAt || a.parsedOfferEndsAt > liveTime);
        const aFinal = aExtraActive ? aPrice - aPrice * (aExtra / 100) : aPrice;
        const ahorroA = aOld - aFinal;

        const bOld = Number(b.oldPrice) || Number(b.price);
        const bPrice = Number(b.price) || 0;
        const bExtra = Number(b.discount) || Number(b.offerDiscount) || 0;
        const bExtraActive = bExtra > 0 && (!b.parsedOfferEndsAt || b.parsedOfferEndsAt > liveTime);
        const bFinal = bExtraActive ? bPrice - bPrice * (bExtra / 100) : bPrice;
        const ahorroB = bOld - bFinal;

        return ahorroB - ahorroA;
      });
  } else if (isWishlist) {
    // 🌟 LÓGICA DE EXTRACCIÓN DE FAVORITOS 🌟
    let likedItems = {};
    try {
      likedItems = JSON.parse(localStorage.getItem("userLikes") || "{}");
    } catch {
      likedItems = {};
    }
    baseFiltered = products.filter((p) => likedItems[p.id]);
  } else if (isRandomAll) {
    baseFiltered = shuffledProducts;
  } else if (!isHomeAll) {
    // Filtro por sesión específica
    baseFiltered = products.filter((p) => p.sessionId === activeFilter);
  } else if (isPriceFilterActive) {
    // Si el usuario mueve el deslizador de precio desde el inicio, mostramos los productos que coinciden
    baseFiltered = [...products].sort(
      (a, b) => (getProductStock(b) > 0 ? 1 : 0) - (getProductStock(a) > 0 ? 1 : 0)
    );
  }

  const filtered =
    isPriceFilterActive && !isDollarOne && !isDollarTwo
      ? baseFiltered.filter((p) => {
          const fp = getProductPricing(p).finalPrice;
          return fp >= effectiveRange[0] && fp <= effectiveRange[1];
        })
      : baseFiltered;

  // Controles visibles de exploración: banner boutique aleatorio + filtro por rango de precio
  const explorerControls = (
    <div className="space-y-3.5 mt-2 mb-6">
      {isRandomAll ? (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={triggerRandomView}
            className="relative overflow-hidden flex items-center justify-center gap-2 py-3.5 px-3 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-600 text-white font-black text-[11px] uppercase tracking-wider shadow-[0_10px_24px_-6px_rgba(236,72,153,0.55)] border border-white/40 active:scale-95 transition-all"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4 flex-shrink-0"
              aria-hidden="true"
            >
              <polyline points="16 3 21 3 21 8" />
              <line x1="4" y1="20" x2="21" y2="3" />
              <polyline points="21 16 21 21 16 21" />
              <line x1="15" y1="15" x2="21" y2="21" />
              <line x1="4" y1="4" x2="9" y2="9" />
            </svg>
            <span>Mezclar de nuevo</span>
          </button>
          <button
            type="button"
            onClick={() => onFilter("all")}
            className="flex items-center justify-center gap-2 py-3.5 px-3 rounded-2xl bg-white/95 text-gray-800 hover:text-pink-600 font-black text-[11px] uppercase tracking-wider shadow-[0_8px_20px_-6px_rgba(236,72,153,0.18)] border border-pink-200/80 hover:bg-pink-50/50 active:scale-95 transition-all"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4 flex-shrink-0"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="7" height="7" rx="2" />
              <rect x="14" y="3" width="7" height="7" rx="2" />
              <rect x="3" y="14" width="7" height="7" rx="2" />
              <rect x="14" y="14" width="7" height="7" rx="2" />
            </svg>
            <span>Ver categorías</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={triggerRandomView}
          className="group relative w-full rounded-[2rem] p-[1.5px] bg-gradient-to-r from-rose-400/85 via-pink-500/80 to-purple-500/85 shadow-[0_12px_28px_-8px_rgba(236,72,153,0.38)] hover:shadow-[0_16px_34px_-6px_rgba(236,72,153,0.5)] active:scale-[0.98] transition-all duration-300 text-left overflow-hidden"
        >
          <div className="relative rounded-[calc(2rem-1.5px)] bg-gradient-to-br from-rose-50/95 via-white to-purple-50/95 px-4 py-3.5 overflow-hidden">
            {/* Destello diagonal animado */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-shine" />
            {/* Resplandor decorativo suave */}
            <div className="pointer-events-none -top-8 -right-8 absolute w-24 h-24 rounded-full bg-purple-300/20 blur-2xl" />
            <div className="pointer-events-none -bottom-8 -left-6 absolute w-20 h-20 rounded-full bg-pink-300/20 blur-2xl" />

            {/* Fila superior: ícono + insignia + botón AL AZAR */}
            <div className="relative z-10 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 via-pink-500 to-fuchsia-600 text-white flex items-center justify-center flex-shrink-0 shadow-[0_8px_20px_-4px_rgba(236,72,153,0.55)] group-hover:scale-105 group-hover:rotate-3 transition-all duration-300">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-[18px] h-[18px]"
                    aria-hidden="true"
                  >
                    <polyline points="16 3 21 3 21 8" />
                    <line x1="4" y1="20" x2="21" y2="3" />
                    <polyline points="21 16 21 21 16 21" />
                    <line x1="15" y1="15" x2="21" y2="21" />
                    <line x1="4" y1="4" x2="9" y2="9" />
                  </svg>
                </div>
                <span className="inline-flex items-center gap-1 whitespace-nowrap text-[8px] sm:text-[9px] font-black uppercase tracking-[0.16em] text-pink-600 bg-pink-100/80 border border-pink-200/70 px-2.5 py-1 rounded-full">
                  ✨ Descubrimiento
                </span>
              </div>

              <span className="whitespace-nowrap px-3.5 py-1.5 rounded-full bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-600 text-white text-[10px] font-black uppercase tracking-wider shadow-md shadow-pink-500/25 flex items-center gap-1 flex-shrink-0 group-hover:translate-x-0.5 transition-transform">
                <span>Al azar</span>
                <span aria-hidden="true">→</span>
              </span>
            </div>

            {/* Fila inferior: título y subtítulo a ancho completo sin recortes */}
            <div className="relative z-10 mt-2.5">
              <p className="text-[14px] font-black uppercase tracking-wide text-gray-900 leading-tight">
                Ver Todos los Productos
              </p>
              <p className="text-[11px] font-semibold text-gray-500 leading-snug mt-0.5">
                Explora las {products.length} piezas mezcladas al azar
              </p>
            </div>
          </div>
        </button>
      )}

      {!isDollarOne && !isDollarTwo && (
        <PriceRangeFilter
          minBound={minCatalogPrice}
          maxBound={maxCatalogPrice}
          value={effectiveRange}
          onChange={handlePriceChange}
          onReset={() => setPriceRange(null)}
          isActive={isPriceFilterActive}
          resultCount={filtered.length}
        />
      )}
    </div>
  );

  // Si estamos en el inicio y no hay filtro de precio activo, muestra las categorías en 2 columnas
  if (isHomeAll && !isPriceFilterActive) {
    return (
      <div className="px-4 pb-24 animate-in fade-in duration-500">
        {explorerControls}

        <div className="pt-2 pb-4 text-center">
          <h2 className="text-[10px] font-black tracking-[0.5em] text-gray-400 uppercase mb-1.5 text-center">
            Exclusividad
          </h2>
          <h1 className="text-2xl sm:text-3xl font-serif italic text-gray-900 text-center">
            Nuestras Colecciones
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          {sessions.map((session) => {
            const sessionProducts = products.filter((p) => p.sessionId === session.id);
            if (sessionProducts.length === 0) return null;

            const availableProducts = sessionProducts.filter((p) => getProductStock(p) > 0);
            const availableCount = availableProducts.length;
            const coverProduct =
              availableProducts.find((p) => p.image || p.images?.[0]) ||
              sessionProducts.find((p) => p.image || p.images?.[0]) ||
              sessionProducts[0];
            const img = coverProduct?.image || coverProduct?.images?.[0];

            return (
              <button
                key={session.id}
                type="button"
                onClick={() => onFilter(session.id)}
                className="group relative aspect-[3/4] w-full rounded-[1.75rem] overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 active:scale-95 cursor-pointer text-left bg-gray-100 border border-gray-100"
              >
                {img && (
                  <img
                    src={getThumbUrl(img)}
                    onError={handleThumbError(img)}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    alt={session.name}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10 pointer-events-none" />

                {/* Insignia superior: cantidad real disponible */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-start pointer-events-none">
                  <span className="bg-black/65 backdrop-blur-md text-white text-[9px] font-black px-2.5 py-1 rounded-full border border-white/20 flex items-center gap-1.5 shadow-md">
                    <span
                      className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                        availableCount > 0 ? "bg-emerald-400" : "bg-gray-400"
                      }`}
                    />
                    <span>
                      {availableCount} {availableCount === 1 ? "disponible" : "disponibles"}
                    </span>
                  </span>
                </div>

                {/* Nombre + Botón siempre visible (toda la tarjeta abre la categoría) */}
                <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col items-center text-center gap-2 pointer-events-none">
                  <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-wide leading-tight line-clamp-2 drop-shadow-md">
                    {session.name}
                  </h3>
                  <span className="w-full py-2 px-2 rounded-xl bg-white/95 text-gray-900 text-[8.5px] sm:text-[9.5px] font-black uppercase tracking-wide whitespace-nowrap shadow-lg flex items-center justify-center gap-1 group-hover:bg-pink-500 group-hover:text-white transition-colors">
                    <span>Ver más productos</span>
                    <span aria-hidden="true">→</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const visibleProducts = filtered.slice(0, visibleCount);
  const currentSessionName = sessions.find((s) => s.id === activeFilter)?.name;

  return (
    <div className="px-4 pb-24 animate-in fade-in duration-500">
      {explorerControls}

      <div className="flex flex-col items-center py-6">
        <h2 className="text-2xl font-light tracking-[0.2em] text-gray-900 uppercase text-center flex items-center gap-2">
          {isDollarOne
            ? "🔥 Todo a $1"
            : isDollarTwo
            ? "⚡ Todo a $2"
            : isRandomAll
            ? "🎲 Todo el Catálogo"
            : isHomeAll && isPriceFilterActive
            ? "💲 Filtro por Precio"
            : isTopTen
            ? "🏆 Ranking Top 10"
            : isNewArrivals
            ? "✨ Lo Nuevo"
            : isOfertas
            ? "🔥 Ofertas Hot"
            : isWishlist
            ? "💖 Mis Favoritos"
            : currentSessionName || "Colección"}
        </h2>
        <button
          type="button"
          onClick={() => {
            setPriceRange(null);
            onFilter("all");
          }}
          className="mt-4 text-[9px] font-black text-pink-500 border-b border-pink-200 pb-1 uppercase tracking-widest hover:text-pink-600 transition-colors"
        >
          ← Regresar a Tienda
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 animate-in zoom-in-95 duration-500">
          <span className="text-6xl block mb-4 grayscale opacity-40">
            {isWishlist ? "💔" : isPriceFilterActive || isDollarOne || isDollarTwo ? "🏷️" : "👗"}
          </span>
          <p className="text-gray-400 font-bold text-sm uppercase tracking-widest">
            {isPriceFilterActive
              ? `No hay productos entre $${effectiveRange[0]} y $${effectiveRange[1]}.`
              : isWishlist
              ? "Aún no tienes favoritos."
              : isDollarOne
              ? "No hay artículos de $1 disponibles."
              : isDollarTwo
              ? "No hay artículos de $2 disponibles."
              : "No hay artículos en esta sección."}
          </p>
          {isPriceFilterActive ? (
            <button
              type="button"
              onClick={() => setPriceRange(null)}
              className="mt-5 px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest text-white shadow-md active:scale-95 transition-transform"
              style={{ background: "var(--primary)" }}
            >
              Restablecer rango de precio
            </button>
          ) : (
            isWishlist && (
              <p className="text-[10px] text-gray-400 mt-2">
                ¡Explora y enamórate de nuestras prendas!
              </p>
            )
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-12">
          {visibleProducts.map((p, index) => (
            <ProductCard
              key={p.id}
              product={p}
              onClick={onProductClick}
              rank={isTopTen ? index + 1 : null}
            />
          ))}
        </div>
      )}

      {visibleCount < filtered.length && (
        <div className="flex justify-center mt-16">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 8)}
            className="px-10 py-4 rounded-full text-xs font-black tracking-[0.3em] uppercase bg-black text-white shadow-xl active:scale-95 transition-transform"
          >
            Ver Más
          </button>
        </div>
      )}
    </div>
  );
}
