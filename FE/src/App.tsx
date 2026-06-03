import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import { AdminRoute, ProtectedRoute } from "./components/ProtectedRoute";
import api from "./lib/api";
import AdminCommunities from "./pages/admin/AdminCommunities";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminDashboard from "./pages/admin/AdminDashboard";
import BlogDetail from "./pages/public/BlogDetail";
import Blogs from "./pages/public/Blogs";
import Login from "./pages/public/Login";
import Marketplace from "./pages/public/Marketplace";
import Register from "./pages/public/Register";
import TutorialDetail from "./pages/public/TutorialDetail";
import Tutorials from "./pages/public/Tutorials";
import NotFound from "./pages/shared/NotFound";
import UserCommunities from "./pages/user/UserCommunities";
import UserNotifications from "./pages/user/UserNotifications";
import UserProfile from "./pages/user/UserProfile";
import { useAuthStore } from "./store/useAuthStore";
import { useNotificationStore } from "./store/useNotificationStore";

function App() {
  const setUser = useAuthStore((s) => s.setUser);
  const setInitialized = useAuthStore((s) => s.setInitialized);
  const user = useAuthStore((s) => s.user);
  const fetchUnreadCount = useNotificationStore((s) => s.fetchUnreadCount);
  const clearUnread = useNotificationStore((s) => s.clearUnread);

  useEffect(() => {
    api
      .get("/api/me")
      .then((res) => setUser(res.data))
      .catch(() => {})
      .finally(() => setInitialized());
  }, [setUser, setInitialized]);

  useEffect(() => {
    if (!user) { clearUnread(); return; }
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30_000);
    return () => clearInterval(interval);
  }, [user, fetchUnreadCount, clearUnread]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-24">
          <Routes>
            <Route path="/" element={<Navigate to="/tutorials" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/tutorials" element={<Tutorials />} />
            <Route path="/tutorials/:id" element={<TutorialDetail />} />
            <Route path="/blogs" element={<Blogs />} />
            <Route path="/blogs/:id" element={<BlogDetail />} />
            <Route path="/marketplace" element={<Marketplace />} />

            {/* Legacy redirects */}
            <Route path="/admin/hardware-requests" element={<Navigate to="/marketplace" replace />} />
            <Route path="/user/hardware-requests" element={<Navigate to="/marketplace" replace />} />

            <Route path="/admin">
              <Route path="dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
              <Route path="communities" element={<AdminRoute><AdminCommunities /></AdminRoute>} />
              <Route path="notifications" element={<AdminRoute><AdminNotifications /></AdminRoute>} />
            </Route>
            <Route path="/user">
              <Route path="profile" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
              <Route path="communities" element={<ProtectedRoute><UserCommunities /></ProtectedRoute>} />
              <Route path="notifications" element={<ProtectedRoute><UserNotifications /></ProtectedRoute>} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
