import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate} from 'react-router-dom';
import { Toaster } from "@/components/ui/toaster"
import { AuthProvider, useAuth } from './AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Portfolio from './pages/Portfolio';
import { Register } from './pages/Register';
import { Login } from './pages/Login';
import { ThemeProvider } from './components/theme-provider';
import LandingPage from './pages/LandingPage';
import { Analytics } from "@vercel/analytics/react"
import { GoogleOAuthProvider } from '@react-oauth/google';
import Info from './pages/Info';
import Markets from './pages/Markets';
import Orders from './pages/Orders';
import Account from './pages/Account';
import Admin from './pages/Admin';
import AddEmail from './pages/AddEmail';
import IndianPortfolio from './pages/IndiaPortfolio';
import { HelmetProvider } from 'react-helmet-async';

const ProtectedRoute = ({ children } : {children : React.ReactNode}) => {
  const { isAuthenticated, needsEmail } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (needsEmail === null) return <div role="status" className="p-8 text-center text-[#546A82]">Loading...</div>;
  return needsEmail ? <AddEmail /> : children;
};

const GuestRoute = ({ children } : {children : React.ReactNode}) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/portfolio" replace /> : children;
};

const App = () => {
  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <HelmetProvider>
        <ThemeProvider>
        <AuthProvider>
          <Router>
            <Analytics />
            <div className="flex min-h-screen flex-col bg-[#E8F0F7] text-[#0F2238]">
            <Navbar /> 
              <main className="mx-auto w-full flex-1">
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
                  <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
                  <Route path="/portfolio" element={<ProtectedRoute><Portfolio /></ProtectedRoute>} />
                  <Route path="/portfolioindia" element={<ProtectedRoute><IndianPortfolio /></ProtectedRoute>} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/markets" element={<ProtectedRoute><Markets /></ProtectedRoute>} />
                  <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
                  <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
                  <Route path="/info/:stock" element={<ProtectedRoute><Info /></ProtectedRoute>} />
                  <Route path="/buy" element={<Navigate to="/markets" replace />} />
                  <Route path="/sell" element={<Navigate to="/markets" replace />} />
                  <Route path="/quote" element={<Navigate to="/markets" replace />} />
                  <Route path="/history" element={<Navigate to="/orders" replace />} />
                  <Route path="/profile" element={<Navigate to="/account" replace />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </Router>
          <Toaster />
        </AuthProvider>
        </ThemeProvider>
      </HelmetProvider>
    </GoogleOAuthProvider>
  );
};

export default App;