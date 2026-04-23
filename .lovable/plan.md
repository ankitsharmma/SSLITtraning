
## Creative Crumbs — Luxury Cookie eCommerce Website

### 🎨 Design System
- **Color Palette**: Warm cream `#f6f1eb` (background), deep espresso `#5C4033` (primary), warm mocha `#7A5544` (secondary), gold caramel `#c89b6d` (accent)
- **Typography**: Cormorant Garamond (serif) for headings/logo, Inter (sans-serif) for body text
- **Style**: Boutique Amsterdam bakery — minimal, airy, warm, and premium

---

### 📄 Pages & Features

**1. Home Page**
- Full-screen hero with bakery lifestyle imagery, animated headline, and CTA button
- "Our Philosophy" brand story section with warm editorial layout
- Featured products grid (3 bestsellers) with hover effects
- Testimonials carousel with star ratings
- Newsletter signup with a soft gradient section

**2. Shop Page**
- Product grid (12 products across 3 categories: Signature Cookies, Gift Boxes, Limited Edition)
- Sidebar/top filter bar — filter by category, dietary (vegan, gluten-free), and price range
- Sort dropdown (Bestselling, Price Low–High, Newest)
- Clean product cards with hover zoom, quick "Add to Cart" button, and badge labels (New, Bestseller)

**3. Product Detail Page**
- Large product image gallery with thumbnail slider
- Product name, description, flavor notes, ingredients accordion
- Quantity selector with + / – buttons
- "Add to Cart" with animated cart counter update
- "You may also like" related products section

**4. Cart Page**
- Line items with product image, name, quantity editor, and subtotal
- Coupon code field with validation feedback
- Order summary panel with subtotal, discount, shipping estimate, and total
- Sticky "Proceed to Checkout" CTA

**5. Checkout Page**
- Billing & shipping form with clean field layout
- Shipping method selector (Standard, Express, Free)
- Payment method tabs (Credit Card, PayPal, iDEAL — Netherlands-appropriate)
- Order summary sidebar
- Confirmation screen with branded thank-you message

**6. About Page**
- Brand story with editorial images and pull quotes
- Founder section with warm portrait-style layout
- Values/philosophy pillars (Handcrafted, Sustainable, Local Ingredients)

**7. Contact Page**
- Clean contact form (name, email, message, inquiry type)
- Studio/bakery address, hours, and embedded Google Maps placeholder
- Social media links

---

### 🧩 Global Components
- **Sticky Navbar** with logo, nav links, and live cart counter badge
- **Smooth scroll animations** (fade-in on scroll using Intersection Observer)
- **Premium card styles** with soft shadows, rounded corners, and hover lift effects
- **Mobile-responsive** layout with hamburger menu and stacked cart/checkout views
- **Toast notifications** for add-to-cart and coupon feedback

---

### ⚙️ Technical Approach
- **Frontend-only** with React state management for cart (no backend needed for the UI demo)
- Cart state managed globally via React Context
- Placeholder Unsplash imagery styled for a luxury bakery aesthetic
- All animations via Tailwind CSS transitions + custom keyframes
- Google Fonts loaded via CSS import for Cormorant Garamond + Inter
