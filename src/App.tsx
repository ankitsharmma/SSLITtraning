import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Home from "./pages/Home";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Services from "./pages/Services";
import ServiceDetail from "./pages/ServiceDetail";
import TeamMemberDetail from "./pages/TeamMemberDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Auth from "./pages/Auth";
import StudentDashboard from "./pages/StudentDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";
import VerifyCertificate from "./pages/VerifyCertificate";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AosInit } from "@/components/AosInit";
import { Analytics } from "@/components/Analytics";
import ChatBar from "@/components/ChatBar";
import { ChatCourseProvider } from "@/context/ChatCourseContext";
import { SiteAppearanceApply } from "@/components/SiteAppearanceApply";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { usePresenceHeartbeat } from "@/hooks/usePresenceHeartbeat";

const queryClient = new QueryClient();

function Layout() {
  const location = useLocation();
  const site = useSiteSettings();
  const { user } = useAuth();
  usePresenceHeartbeat(Boolean(user));
  const hideFooter = ["/checkout", "/dashboard", "/admin"].some(p => location.pathname.startsWith(p));
  const showChatBar = !location.pathname.startsWith("/admin") && !site.hide_chat_bar;

  return (
    <div className="app-shell">
      <SiteAppearanceApply />
      <Analytics />
      <AosInit />
      <Navbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/course/:id" element={<CourseDetail />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:id" element={<ServiceDetail />} />
          <Route path="/team/:id" element={<TeamMemberDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<ProtectedRoute><StudentDashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/verify" element={<VerifyCertificate />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      {!hideFooter && <Footer />}
      {showChatBar && <ChatBar />}
    </div>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <CartProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ChatCourseProvider>
              <Layout />
            </ChatCourseProvider>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
