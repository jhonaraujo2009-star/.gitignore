import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebase";
import { getProductPricing } from "../utils/pricingUtils";
import { dispatchOneSignalNotification } from "../utils/orderNotifications";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  // 🌟 MEMORIA DE ELEFANTE: Revisamos si había algo guardado antes
  const [items, setItems] = useState(() => {
    try {
      const localData = localStorage.getItem("luckathys_vip_cart");
      return localData ? JSON.parse(localData) : [];
    } catch (error) {
      return [];
    }
  });
  
  const [isOpen, setIsOpen] = useState(false);
  const [coupon, setCoupon] = useState(null);

  // 🌟 AUTO-GUARDADO: Cada vez que "items" cambia, se guarda en el celular
  useEffect(() => {
    localStorage.setItem("luckathys_vip_cart", JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((product, variant, quantity) => {
    const { finalPrice, oldPrice } = getProductPricing(product);
    setItems((prev) => {
      const key = `${product.id}-${variant?.id || variant?.label || "default"}`;
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          key,
          product,
          variant,
          quantity,
          price: finalPrice,
          oldPrice: oldPrice > finalPrice ? oldPrice : (Number(product.oldPrice) || 0),
        },
      ];
    });
  }, []);

  const removeItem = useCallback((key) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const updateQuantity = useCallback((key, quantity) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key));
    } else {
      setItems((prev) =>
        prev.map((i) => (i.key === key ? { ...i, quantity } : i))
      );
    }
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const createOrder = async (customerData) => {
    try {
      const orderData = {
        customerName: customerData.name || "Cliente",
        customerPhone: customerData.phone || "",
        items: items.map(i => ({
          id: i.product.id,
          name: i.product.name,
          qty: i.quantity,
          price: i.price,
          oldPrice: i.oldPrice || i.product?.oldPrice || 0,
          variant: i.variant?.label || null 
        })),
        totalAmount: total,
        status: "pending",
        createdAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, "orders"), orderData);
      
      // Enviar notificación Push nativa OneSignal para teléfono bloqueado o app cerrada
      dispatchOneSignalNotification(orderData, docRef.id);

      return docRef.id;
    } catch (error) {
      console.error("Error creando orden:", error);
      throw error;
    }
  };

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discountAmount = coupon ? (coupon.type === "percent" ? subtotal * (coupon.value / 100) : coupon.value) : 0;
  const total = Math.max(0, subtotal - discountAmount);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items, addItem, removeItem, updateQuantity, clearCart,
        isOpen, setIsOpen, coupon, setCoupon, subtotal, 
        discount: discountAmount, total, itemCount, createOrder
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);