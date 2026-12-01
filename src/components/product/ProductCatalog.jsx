import { useState, useEffect } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../config/firebase";
import { getProductPricing } from "../../utils/pricingUtils";
import ProductCard from "./ProductCard";

function getProductStock(p) {
  return p.variants?.length
    ? p.variants.reduce((sum, v) => sum + (v.stock || 0), 0)
    : (p.totalStock ?? 0);
}

export default function ProductCatalog({ activeFilter, onProductClick, onFilter }) {
  const [sessions, setSessions] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(8);
  
  // 🌟 RELOJ INVISIBLE PARA OFERTAS
  const [liveTime, setLiveTime] = useState(Date.now());

  // Resetea el conteo visible al cambiar de filtro
  useEffect(() => { 
    setVisibleCount(8); 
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
        setSessions(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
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
          parsedOfferEndsAt: endTime 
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

  let filtered = [];
  const isTopTen = activeFilter === "top";
  const isNewArrivals = activeFilter === "new";
  const isOfertas = activeFilter === "ofertas";
  const isWishlist = activeFilter === "wishlist";
  const isDollarOne = activeFilter === "dollar1";
  const isDollarTwo = activeFilter === "dollar2";

  if (isDollarOne) {
    // Solo artículos cuyo precio final actual es exactamente $1
    filtered = products
      .filter((p) => Math.abs(getProductPricing(p).finalPrice - 1) < 0.001)
      .sort((a, b) => (getProductStock(b) > 0 ? 1 : 0) - (getProductStock(a) > 0 ? 1 : 0));

  } else if (isDollarTwo) {
    // Solo artículos cuyo precio final actual es exactamente $2
    filtered = products
      .filter((p) => Math.abs(getProductPricing(p).finalPrice - 2) < 0.001)
      .sort((a, b) => (getProductStock(b) > 0 ? 1 : 0) - (getProductStock(a) > 0 ? 1 : 0));

  } else if (isTopTen) {
    // Solo productos con ventas reales
    filtered = [...products]
      .filter(p => (p.salesCount || 0) > 0)
      .sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0))
      .slice(0, 10);
      
  } else if (isNewArrivals) {
    // Productos de la última semana o marcados como nuevos
    const unaSemanaAtras = Date.now() - 7 * 24 * 60 * 60 * 1000;
    filtered = products
      .filter(p => p.createdAtMs >= unaSemanaAtras || p.isNew)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
      
  } else if (isOfertas) {
    // 🌟 NUEVA CALCULADORA DE OFERTAS 🌟
    filtered = products.filter(p => {
      const pOld = Number(p.oldPrice) || 0;
      const pPrice = Number(p.price) || 0;
      const pExtra = Number(p.discount) || Number(p.offerDiscount) || 0;
      const isFlashOffer = Boolean(p.parsedOfferEndsAt && p.parsedOfferEndsAt > liveTime);
      const isExtraActive = pExtra > 0 && (!p.parsedOfferEndsAt || isFlashOffer);
      const finalPrice = isExtraActive ? pPrice - (pPrice * (pExtra / 100)) : pPrice;
      
      const hasDiscount = pOld > finalPrice || isExtraActive;
      
      return hasDiscount || isFlashOffer;
    }).sort((a, b) => {
      const aOld = Number(a.oldPrice) || Number(a.price);
      const aPrice = Number(a.price) || 0;
      const aExtra = Number(a.discount) || Number(a.offerDiscount) || 0;
      const aExtraActive = aExtra > 0 && (!a.parsedOfferEndsAt || a.parsedOfferEndsAt > liveTime);
      const aFinal = aExtraActive ? aPrice - (aPrice * (aExtra / 100)) : aPrice;
      const ahorroA = aOld - aFinal;

      const bOld = Number(b.oldPrice) || Number(b.price);
      const bPrice = Number(b.price) || 0;
      const bExtra = Number(b.discount) || Number(b.offerDiscount) || 0;
      const bExtraActive = bExtra > 0 && (!b.parsedOfferEndsAt || b.parsedOfferEndsAt > liveTime);
      const bFinal = bExtraActive ? bPrice - (bPrice * (bExtra / 100)) : bPrice;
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
    filtered = products.filter(p => likedItems[p.id]);

  } else if (activeFilter && activeFilter !== "all") {
    // Filtro por sesión específica
    filtered = products.filter(p => p.sessionId === activeFilter);
  }

  // Si no hay filtro, muestra las categorías/sesiones
  if (!activeFilter || activeFilter === "all") {
    return (
      <div className="px-4 pb-24 space-y-8 animate-in fade-in duration-500">
        <div className="pt-4 pb-2 text-center">
          <h2 className="text-[10px] font-black tracking-[0.5em] text-gray-400 uppercase mb-2 text-center">
            Exclusividad
          </h2>
          <h1 className="text-3xl font-serif italic text-gray-900 text-center">
            Nuestras Colecciones
          </h1>
        </div>
        
        <div className="grid grid-cols-1 gap-8">
          {sessions.map((session) => {
            const sessionProducts = products.filter(p => p.sessionId === session.id);
            if (sessionProducts.length === 0) return null;
            
            const img = sessionProducts[0]?.image || sessionProducts[0]?.images?.[0];
            
            return (
              <div 
                key={session.id} 
                onClick={() => onFilter(session.id)} 
                className="group relative h-[420px] w-full rounded-[3rem] overflow-hidden shadow-2xl transition-all active:scale-95 cursor-pointer"
              >
                {img && (
                  <img 
                    src={img} 
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-[3s] group-hover:scale-110" 
                    alt={session.name} 
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                
                <div className="absolute inset-0 flex flex-col items-center justify-end pb-12">
                  <h3 className="text-3xl font-light text-white uppercase tracking-[0.2em] mb-4">
                    {session.name}
                  </h3>
                  <button className="text-[10px] text-white/90 font-bold uppercase tracking-[0.3em] backdrop-blur-md bg-white/10 px-8 py-2.5 rounded-full border border-white/20">
                    Explorar
                  </button>
                </div>
              </div>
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
      <div className="flex flex-col items-center py-8">
        <h2 className="text-2xl font-light tracking-[0.2em] text-gray-900 uppercase text-center flex items-center gap-2">
          {isDollarOne ? "🔥 Todo a $1" :
           isDollarTwo ? "⚡ Todo a $2" :
           isTopTen ? "🏆 Ranking Top 10" : 
           isNewArrivals ? "✨ Lo Nuevo" : 
           isOfertas ? "🔥 Ofertas Hot" : 
           isWishlist ? "💖 Mis Favoritos" : 
           currentSessionName || "Colección"}
        </h2>
        <button 
          onClick={() => onFilter("all")} 
          className="mt-4 text-[9px] font-black text-pink-500 border-b border-pink-200 pb-1 uppercase tracking-widest hover:text-pink-600 transition-colors"
        >
          ← Regresar a Tienda
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 animate-in zoom-in-95 duration-500">
          <span className="text-6xl block mb-4 grayscale opacity-40">
            {isWishlist ? "💔" : isDollarOne || isDollarTwo ? "🏷️" : "👗"}
          </span>
          <p className="text-gray-400 font-bold text-sm uppercase tracking-widest">
            {isWishlist
              ? "Aún no tienes favoritos."
              : isDollarOne
              ? "No hay artículos de $1 disponibles."
              : isDollarTwo
              ? "No hay artículos de $2 disponibles."
              : "No hay artículos en esta sección."}
          </p>
          {isWishlist && (
            <p className="text-[10px] text-gray-400 mt-2">
              ¡Explora y enamórate de nuestras prendas!
            </p>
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
            onClick={() => setVisibleCount(prev => prev + 8)} 
            className="px-10 py-4 rounded-full text-xs font-black tracking-[0.3em] uppercase bg-black text-white shadow-xl active:scale-95 transition-transform"
          >
            Ver Más
          </button>
        </div>
      )}
    </div>
  );
}