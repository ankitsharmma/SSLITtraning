import { useState } from "react";
import { Link } from "react-router-dom";
import { Trash2, ShoppingCart, ArrowRight, Tag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { Seo } from "@/components/Seo";

export default function Cart() {
  const { items, removeFromCart, clearCart, subtotal, discount, appliedCoupon, applyCoupon, removeCoupon, total } = useCart();
  const [couponInput, setCouponInput] = useState("");

  if (items.length === 0) {
    return (
      <div className="pt-32 min-h-screen flex flex-col items-center justify-center text-center px-6">
        <Seo title="Cart" path="/cart" noindex />
        <ShoppingCart size={64} className="text-muted-foreground/30 mb-6" />
        <h1 className="font-heading text-3xl font-bold text-foreground">Your Cart is Empty</h1>
        <p className="font-sans text-muted-foreground mt-3">Explore our courses and start your tech journey.</p>
        <Link to="/courses" className="btn-primary inline-flex items-center gap-2 mt-8">
          Browse Courses <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-24 min-h-screen">
      <Seo title="Cart" path="/cart" noindex />
      <section className="section-padding">
        <div className="max-w-5xl mx-auto">
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground mb-8">Your Cart</h1>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Items */}
            <div className="md:col-span-2 space-y-4">
              {items.map(item => (
                <div key={item.course.id} className="card-tech p-4 flex gap-4">
                  <img src={item.course.image} alt={item.course.title} className="w-28 h-20 object-cover rounded-lg shrink-0" />
                  <div className="flex-1 min-w-0">
                    <Link to={`/course/${item.course.id}`} className="font-heading text-sm font-semibold text-foreground hover:text-primary transition-colors line-clamp-1">
                      {item.course.title}
                    </Link>
                    <p className="font-sans text-xs text-muted-foreground mt-1">{item.course.instructor} • {item.course.duration}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-heading text-lg font-bold text-foreground">${item.course.price}</span>
                      <button onClick={() => removeFromCart(item.course.id)} className="text-destructive hover:text-destructive/80 transition-colors p-1">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              <button onClick={clearCart} className="font-sans text-sm text-muted-foreground hover:text-destructive transition-colors">
                Clear cart
              </button>
            </div>

            {/* Summary */}
            <div className="card-tech p-6 h-fit sticky top-28">
              <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Order Summary</h2>

              {/* Coupon */}
              <div className="mb-4">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
                    <span className="flex items-center gap-2 font-sans text-sm text-primary font-medium">
                      <Tag size={14} /> {appliedCoupon}
                    </span>
                    <button onClick={removeCoupon} className="font-sans text-xs text-destructive">Remove</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={e => setCouponInput(e.target.value)}
                      placeholder="Coupon code"
                      className="input-field text-sm flex-1"
                      maxLength={20}
                    />
                    <button onClick={async () => { await applyCoupon(couponInput); setCouponInput(""); }} className="bg-secondary text-secondary-foreground text-xs font-semibold px-4 rounded-lg hover:opacity-90 transition-opacity">
                      Apply
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-3 text-sm border-t border-border pt-4">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-medium text-foreground">${subtotal.toFixed(2)}</span></div>
                {discount > 0 && <div className="flex justify-between text-primary"><span>Discount</span><span>-${discount.toFixed(2)}</span></div>}
                <div className="flex justify-between border-t border-border pt-3 text-base">
                  <span className="font-semibold text-foreground">Total</span>
                  <span className="font-heading text-xl font-bold text-foreground">${total.toFixed(2)}</span>
                </div>
              </div>

              <Link to="/checkout" className="btn-accent w-full text-center mt-6 block">
                Proceed to Checkout
              </Link>
              <p className="font-sans text-xs text-muted-foreground text-center mt-3">Secure checkout • 30-day money-back guarantee</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
