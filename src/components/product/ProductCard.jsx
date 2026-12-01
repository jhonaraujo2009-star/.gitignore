import { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import { getThumbUrl, handleThumbError } from "../../utils/imageUrl";

export default function ProductCard({ product, onClick, rank }) {
  const { bsPrice } = useApp();
  const [timeLeft, setTimeLeft] = useState("");

  const productThumbnail = product.image || (product.images && product.images[0]) || product.imageUrl;
  const totalStock = product.variants?.length
    ? product.variants.reduce((sum, v) => sum + (v.stock || 0), 0)
    : (product.totalStock ?? 0);

  const isSoldOut = totalStock === 0;
  const lowStock = totalStock > 0 && totalStock <= 5;

  // 🌟 LÓGICA DE DESCUENTOS APILADOS (STACKED DISCOUNTS) 🌟
  const rawOldPrice = Number(product.oldPrice) || 0; // Ejemplo: 20
  const rawPrice = Number(product.price) || 0;       // Ejemplo: 10
  
  // Soporta si en tu panel admin lo llamaste 'discount' o 'offerDiscount'
  const extraDiscountPerc = Number(product.discount) || Number(product.offerDiscount) || 0; 

  // 🌟 DETECTIVE DE OFERTAS (Encuentra el tiempo sin importar cómo lo guardó el Admin) 🌟
  let endTime = product.parsedOfferEndsAt || 0;
  if (!endTime) {
    if (product.offerEndsAt) {
      endTime = product.offerEndsAt?.toMillis ? product.offerEndsAt.toMillis() : new Date(product.offerEndsAt).getTime();
      // Si el admin puso solo "24" en lugar de una fecha
      if (endTime < 100000) endTime = (product.createdAtMs || Date.now()) + (endTime * 60 * 60 * 1000);
    } else if (product.horas || product.duracion || product.hours) {
      endTime = (product.createdAtMs || Date.now()) + (Number(product.horas || product.duracion || product.hours) * 60 * 60 * 1000);
    }
  }

  const isFlashOffer = endTime > Date.now() && (timeLeft !== "EXPIRED");
  const isExtraDiscountActive = extraDiscountPerc > 0 && (!endTime || isFlashOffer);

  // Calculamos el precio real a cobrar (aplica el % de descuento extra solo si la oferta sigue activa)
  const finalPrice = isExtraDiscountActive
    ? Number((rawPrice - (rawPrice * (extraDiscountPerc / 100))).toFixed(2))
    : rawPrice;

  // Qué precio tachamos? Si hay precio viejo, tachamos ese. Si hay descuento extra activo, tachamos el precio base.
  const displayCrossedPrice = rawOldPrice > rawPrice ? rawOldPrice : (isExtraDiscountActive ? rawPrice : 0);

  // 🌟 CÁLCULO DE ETIQUETAS (BADGES) 🌟
  let baseDiscountPerc = 0;
  if (rawOldPrice > rawPrice) {
    baseDiscountPerc = Math.round(((rawOldPrice - rawPrice) / rawOldPrice) * 100);
  } else if (isExtraDiscountActive && rawOldPrice === 0) {
    baseDiscountPerc = extraDiscountPerc; // Si solo hay extra activo, se vuelve el principal
  }

  const hasDiscount = (displayCrossedPrice > finalPrice) || isFlashOffer;

  // RELOJ EN VIVO
  useEffect(() => {
    if (!endTime || endTime <= Date.now()) return;
    const updateClock = () => {
      const distance = endTime - Date.now();
      if (distance <= 0) {
        setTimeLeft("EXPIRED");
        return false;
      }
      const h = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((distance % (1000 * 60)) / 1000);
      setTimeLeft(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
      return true;
    };
    updateClock();
    const interval = setInterval(() => {
      if (!updateClock()) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [endTime]);

  return (
    <button
      onClick={() => !isSoldOut && onClick(product)}
      className={`relative text-left bg-white/80 backdrop-blur-sm rounded-[2.5rem] overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 active:scale-95 border border-white w-full group ${isSoldOut ? "opacity-70 cursor-default" : "cursor-pointer"}`}
    >
      {rank && (
        <div className="absolute top-3 right-3 z-30 flex flex-col items-center">
          <div className="relative animate-bounce">
             <span className={`flex items-center justify-center w-8 h-8 rounded-full shadow-lg font-black text-xs border-2 ${
               rank === 1 ? "bg-yellow-400 border-yellow-200 text-yellow-900" :
               rank === 2 ? "bg-slate-300 border-slate-100 text-slate-700" :
               rank === 3 ? "bg-orange-400 border-orange-200 text-orange-900" :
               "bg-white border-gray-100 text-gray-400"
             }`}>
               {rank <= 3 ? "🏆" : rank}
             </span>
          </div>
        </div>
      )}

      {/* 🌟 RELOJ FLOTANTE 🌟 */}
      {isFlashOffer && timeLeft && timeLeft !== "EXPIRED" && !isSoldOut && (
        <div className="absolute top-3 left-3 z-30 bg-black/80 backdrop-blur-md text-white text-[9px] font-black px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-xl border border-white/20">
          <span className="animate-spin-slow">⏳</span> {timeLeft}
        </div>
      )}

      <div className="relative aspect-[4/5] overflow-hidden bg-gray-50/50">
        {productThumbnail && (
          <img
            src={getThumbUrl(productThumbnail)}
            onError={handleThumbError(productThumbnail)}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-[2s] group-hover:scale-110"
          />
        )}

        {!isSoldOut && !isFlashOffer && (
          <div className="absolute top-3 right-3 z-20">
            <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-[9px] font-black uppercase tracking-widest shadow-xl backdrop-blur-md border ${
              lowStock ? "bg-red-500/95 text-white border-red-400 animate-pulse" : "bg-white/90 text-gray-800 border-white/50"
            }`}>
              <span className={lowStock ? "text-white" : "text-green-500"}>●</span> Quedan {totalStock}
            </span>
          </div>
        )}

        {/* 🌟 ETIQUETAS DE DESCUENTO VIP 🌟 */}
        {hasDiscount && !isSoldOut && (
          <div className="absolute bottom-3 right-3 z-20 flex flex-col gap-1 items-end">
            
            {/* Etiqueta Redonda Principal */}
            {baseDiscountPerc > 0 && (
              <div className="bg-red-600 text-white flex flex-col items-center justify-center w-11 h-11 rounded-full shadow-xl border-2 border-white animate-pulse">
                <span className="text-[10px] font-black leading-none">-{baseDiscountPerc}%</span>
                <span className="text-[7px] font-bold uppercase">OFF</span>
              </div>
            )}

            {/* Etiqueta Brillante de Descuento Extra */}
            {isExtraDiscountActive && rawOldPrice > rawPrice && (
              <div className="bg-gradient-to-r from-pink-500 to-purple-500 text-white px-2 py-1 rounded-lg shadow-lg border border-white/50 animate-bounce">
                <span className="text-[9px] font-black leading-none uppercase tracking-wider">-{extraDiscountPerc}% Extra</span>
              </div>
            )}
          </div>
        )}

        {isSoldOut && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-10">
            <span className="bg-white text-black text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-widest shadow-2xl">Agotado</span>
          </div>
        )}
      </div>

      <div className="p-4 bg-transparent">
        <h3 className="text-[13px] font-bold text-gray-800 leading-tight line-clamp-2 h-9 mb-1 group-hover:text-pink-600 transition-colors uppercase">
          {product.name}
        </h3>
        
        <div className="flex flex-col">
          {hasDiscount ? (
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-red-600">${finalPrice.toFixed(2)}</span>
                {displayCrossedPrice > 0 && <span className="text-xs font-bold text-gray-400 line-through">${displayCrossedPrice.toFixed(2)}</span>}
              </div>
              <div className="flex items-center gap-1">
                {isFlashOffer ? (
                  <span className="text-[8px] font-black text-white bg-red-600 px-1.5 rounded-sm uppercase tracking-tighter">⚡ Flash</span>
                ) : (
                  <span className="text-[8px] font-black text-white bg-orange-500 px-1.5 rounded-sm uppercase tracking-tighter">🔥 Oferta</span>
                )}
                <span className="text-[9px] text-gray-400 font-bold uppercase">Bs. {bsPrice(finalPrice)}</span>
              </div>
            </div>
          ) : (
            <>
              <span className="text-lg font-black text-gray-900">${finalPrice.toFixed(2)}</span>
              <span className="text-[9px] text-gray-400 font-bold uppercase">Bs. {bsPrice(finalPrice)}</span>
            </>
          )}
        </div>
      </div>
    </button>
  );
}