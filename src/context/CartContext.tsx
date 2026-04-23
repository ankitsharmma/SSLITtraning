import React, { createContext, useContext, useState, useCallback } from "react";
import { Course } from "@/data/courses";
import { couponsApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";

export interface CartItem {
  course: Course;
  quantity: number;
}

interface CouponData {
  code: string;
  discount_type: string;
  discount_value: number;
  id: string;
}

interface CartContextValue {
  items: CartItem[];
  addToCart: (course: Course) => void;
  removeFromCart: (courseId: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  discount: number;
  appliedCoupon: string | null;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  total: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponData, setCouponData] = useState<CouponData | null>(null);

  const addToCart = useCallback((course: Course) => {
    setItems(prev => {
      const existing = prev.find(i => i.course.id === course.id);
      if (existing) {
        toast({ title: "Already in cart", description: `${course.title} is already in your cart.` });
        return prev;
      }
      return [...prev, { course, quantity: 1 }];
    });
    toast({ title: "Added to cart", description: `${course.title} has been added to your cart.` });
  }, []);

  const removeFromCart = useCallback((courseId: string) => {
    setItems(prev => prev.filter(i => i.course.id !== courseId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
    setCouponData(null);
  }, []);

  const applyCoupon = useCallback(async (code: string): Promise<boolean> => {
    const upper = code.toUpperCase().trim();
    const subtotal = items.reduce((sum, i) => sum + i.course.price, 0);
    try {
      const data = await couponsApi.validate(upper, undefined, subtotal);
      if (!data) {
        toast({ title: "Invalid coupon", description: "This coupon code is not valid.", variant: "destructive" });
        return false;
      }
      setAppliedCoupon(upper);
      setCouponData({ code: upper, discount_type: data.discount_type, discount_value: data.discount_value, id: data.id || data._id });
      const discountLabel = data.discount_type === "percentage" ? `${data.discount_value}%` : `$${data.discount_value}`;
      toast({ title: "Coupon applied!", description: `${discountLabel} discount applied.` });
      return true;
    } catch {
      toast({ title: "Invalid coupon", description: "This coupon code is not valid.", variant: "destructive" });
      return false;
    }
  }, [items]);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    setCouponData(null);
  }, []);

  const totalItems = items.length;
  const subtotal = items.reduce((sum, i) => sum + i.course.price, 0);
  let discount = 0;
  if (couponData) {
    if (couponData.discount_type === "percentage") discount = subtotal * (couponData.discount_value / 100);
    else discount = Math.min(couponData.discount_value, subtotal);
  }
  const total = Math.max(0, subtotal - discount);

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, clearCart, totalItems, subtotal, discount, appliedCoupon, applyCoupon, removeCoupon, total }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
