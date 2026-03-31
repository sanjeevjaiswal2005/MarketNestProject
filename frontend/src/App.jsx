import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

// Pages
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import MarketplacePage from "./pages/MarketplacePage";
import ProductDetailPage from "./pages/ProductDetailPage";
import DashboardPage from "./pages/DashboardPage";
import ProductFormPage from "./pages/ProductFormPage";

// Layout
import Navbar from "./components/layout/Navbar";
import LoadingScreen from "./components/ui/LoadingScreen";

/**
 * ProtectedRoute: Redirects unauthenticated users to /login.
 */
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

/**
 * BrandRoute: Only accessible to brand users.
 */
const BrandRoute = ({ children }) => {
  const { user, loading, isBrand } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (!isBrand) return <Navigate to="/" replace />;
  return children;
};

/**
 * GuestRoute: Redirects logged-in users away from login/signup pages.
 */
const GuestRoute = ({ children }) => {
  const { user, loading, isBrand } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to={isBrand ? "/dashboard" : "/"} replace />;
  return children;
};

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/" element={<MarketplacePage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />

        {/* Guest only */}
        <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
        <Route path="/signup" element={<GuestRoute><SignupPage /></GuestRoute>} />

        {/* Brand only */}
        <Route path="/dashboard" element={<BrandRoute><DashboardPage /></BrandRoute>} />
        <Route path="/dashboard/products/new" element={<BrandRoute><ProductFormPage /></BrandRoute>} />
        <Route path="/dashboard/products/:id/edit" element={<BrandRoute><ProductFormPage /></BrandRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
