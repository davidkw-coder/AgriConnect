import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, type Location } from 'react-router-dom'
import BuyerLayout from './components/layout/BuyerLayout'
import BuyerOverview from './pages/buyer/BuyerOverview'
import SavedProducts from './pages/buyer/SavedProducts'
import PurchaseInquiries from './pages/buyer/PurchaseInquiries'
import Messages from './pages/buyer/Messages'
import AccountSettings from './pages/buyer/AccountSettings'
import Marketplace from './pages/public/Marketplace.jsx'
import ExploreProducts from './pages/public/ExploreProducts.jsx'
import ProductDetail from './pages/public/ProductDetail.jsx'
import FarmerStorefront from './pages/public/FarmerStorefront.jsx'
import SignIn from './pages/public/SignIn.jsx'
import Register from './pages/public/Register.jsx'
import ForgotPassword from './pages/public/ForgotPassword.jsx'
import MainLayout from './components/layout/MainLayout.jsx'
import FarmerLayout from './components/layout/FarmerLayout'
import { FarmerWorkspaceProvider } from './context/FarmerWorkspaceProvider'
import { AdminWorkspaceProvider } from './context/AdminWorkspaceProvider'
import AdminLayout from './components/layout/AdminLayout'
import { CategoryWorkspaceProvider } from './context/CategoryWorkspaceProvider'
import { ReportWorkspaceProvider } from './context/ReportWorkspaceProvider'
import { SettingsWorkspaceProvider } from './context/SettingsWorkspaceProvider'
import { AuthProvider } from './auth/AuthProvider'
import { LanguageProvider } from './i18n/LanguageProvider'
import RequireRole from './auth/RequireRole'
import { useAuth } from './auth/useAuth'
import ChangePassword from './pages/public/ChangePassword'
import './styles/phase5.css'

const FarmerOverview = lazy(() => import('./pages/farmer/FarmerOverview'))
const MyProducts = lazy(() => import('./pages/farmer/MyProducts'))
const AddProduct = lazy(() => import('./pages/farmer/AddProduct'))
const FarmerInquiries = lazy(() => import('./pages/farmer/FarmerInquiries'))
const FarmPerformance = lazy(() => import('./pages/farmer/FarmPerformance'))
const FarmProfile = lazy(() => import('./pages/farmer/FarmProfile'))
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'))
const UserManagement = lazy(() => import('./pages/admin/UserManagement'))
const FarmerVerification = lazy(() => import('./pages/admin/FarmerVerification'))
const ProductModeration = lazy(() => import('./pages/admin/ProductModeration'))
const Categories = lazy(() => import('./pages/admin/Categories'))
const ReportsAndSafety = lazy(() => import('./pages/admin/ReportsAndSafety'))
const PlatformSettings = lazy(() => import('./pages/admin/PlatformSettings'))
const UIKitAndStates = lazy(() => import('./pages/shared/UIKitAndStates'))
const SendPurchaseInquiry = lazy(() => import('./pages/buyer/SendPurchaseInquiry'))
const PageDirectory = lazy(() => import('./pages/shared/PageDirectory'))

function RedirectSignedInAdmin() {
  const { user, loading } = useAuth()
  if (loading) return <div className="admin-loading">Checking your session...</div>
  if (user?.role === 'ADMIN') {
    return <Navigate to={user.mustChangePassword ? '/change-password' : '/admin/dashboard'} replace />
  }
  return <Outlet />
}

function AppRoutes() {
  const location = useLocation()
  const locationState = location.state as { backgroundLocation?: Location } | null
  const isInquiryRoute = location.pathname === '/buyer/inquiries/new'
  const fallbackProductLocation: Location = { ...location, pathname:'/products/fresh-tomatoes', search:'', hash:'', state:null }
  const backgroundLocation = locationState?.backgroundLocation ?? (isInquiryRoute ? fallbackProductLocation : undefined)
  return (
    <Suspense fallback={<div className="admin-loading">Loading page...</div>}>
      <Routes location={backgroundLocation ?? location}>
        <Route element={<RedirectSignedInAdmin />}>
          <Route path="/" element={<MainLayout><Marketplace /></MainLayout>} />
          <Route path="/products" element={<MainLayout><ExploreProducts /></MainLayout>} />
          <Route path="/products/:id" element={<MainLayout><ProductDetail /></MainLayout>} />
          <Route path="/farmers/:id" element={<FarmerStorefront />} />
          <Route path="/pages" element={<MainLayout><PageDirectory /></MainLayout>} />
        </Route>
        <Route path="/login" element={<SignIn />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route element={<RequireRole role="BUYER" />}>
          <Route element={<BuyerLayout />}>
          <Route path="/buyer/dashboard" element={<BuyerOverview />} />
          <Route path="/buyer/saved-products" element={<SavedProducts />} />
          <Route path="/buyer/inquiries" element={<PurchaseInquiries />} />
          <Route path="/buyer/messages" element={<Messages />} />
          <Route path="/buyer/settings" element={<AccountSettings />} />
          </Route>
        </Route>
        <Route element={<RequireRole role="FARMER" />}>
          <Route element={<FarmerLayout />}>
          <Route path="/farmer/dashboard" element={<FarmerOverview />} />
          <Route path="/farmer/products" element={<MyProducts />} />
          <Route path="/farmer/products/add" element={<AddProduct />} />
          <Route path="/farmer/inquiries" element={<FarmerInquiries />} />
          <Route path="/farmer/messages" element={<Messages />} />
          <Route path="/farmer/performance" element={<FarmPerformance />} />
          <Route path="/farmer/profile" element={<FarmProfile />} />
          </Route>
        </Route>
        <Route element={<RequireRole role="ADMIN" />}>
          <Route element={<AdminWorkspaceProvider><AdminLayout /></AdminWorkspaceProvider>}>
          <Route path="/admin/dashboard" element={<AdminOverview />} />
          <Route path="/admin/users" element={<UserManagement />} />
          <Route path="/admin/farmer-verification" element={<FarmerVerification />} />
          <Route path="/admin/product-moderation" element={<ProductModeration />} />
          <Route path="/admin/categories" element={<Categories />} />
          <Route path="/admin/reports-safety" element={<ReportsAndSafety />} />
          <Route path="/admin/settings" element={<PlatformSettings />} />
          </Route>
        </Route>
        <Route path="/change-password" element={<ChangePassword />} />
        <Route path="/design-system" element={<UIKitAndStates />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {isInquiryRoute && <Routes><Route element={<RequireRole role="BUYER" />}><Route path="/buyer/inquiries/new" element={<SendPurchaseInquiry />} /></Route></Routes>}
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
      <AuthProvider>
      <FarmerWorkspaceProvider>
        <CategoryWorkspaceProvider>
          <ReportWorkspaceProvider>
            <SettingsWorkspaceProvider>
              <AppRoutes />
            </SettingsWorkspaceProvider>
          </ReportWorkspaceProvider>
        </CategoryWorkspaceProvider>
      </FarmerWorkspaceProvider>
      </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  )
}
