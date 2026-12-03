import { useState, useEffect } from "react";
import { Navigate, useLocation, Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getAdminAllowedPaths } from "@/lib/adminPermissions";
import { AdminSidebar } from "./AdminSidebar";
import { AdminHeader } from "./AdminHeader";
import { Button } from "@/components/ui/button";

interface AdminLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const AdminLayout = ({ title, subtitle, children }: AdminLayoutProps) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  const [allowedPaths, setAllowedPaths] = useState<string[]>(() =>
    getAdminAllowedPaths(profile?.email, profile?.role)
  );

  useEffect(() => {
    const syncPerms = () => setAllowedPaths(getAdminAllowedPaths(profile?.email, profile?.role));
    syncPerms();
    window.addEventListener("admin_permissions_updated", syncPerms);
    return () => window.removeEventListener("admin_permissions_updated", syncPerms);
  }, [profile?.email, profile?.role]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <p className="font-bengali text-sm text-muted-foreground">লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  const isSuperAdmin = profile?.role === "super_admin";
  const hasAccess =
    isSuperAdmin ||
    allowedPaths.some(
      (p) =>
        location.pathname === p ||
        (p !== "/admin/dashboard" && location.pathname.startsWith(p))
    );

  const fallbackPath = allowedPaths.includes("/admin/dashboard")
    ? "/admin/dashboard"
    : allowedPaths[0] || "/admin/dashboard";

  return (
    <div className="flex h-screen h-dvh w-full overflow-hidden bg-muted/20 text-foreground">
      {/* Sidebar - fixed and non-scrolling with page */}
      <AdminSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Main Content Area - only this section scrolls */}
      <div className="flex flex-1 flex-col h-full min-w-0 overflow-hidden">
        <AdminHeader
          title={title}
          subtitle={subtitle}
          onOpenSidebar={() => setIsSidebarOpen(true)}
        />
        <main id="admin-main" className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mx-auto max-w-7xl">
            {hasAccess ? (
              children
            ) : (
              <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50/50 p-8 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                  <ShieldAlert className="h-7 w-7" />
                </div>
                <h2 className="font-bengali text-xl font-bold text-slate-900">
                  এই পেজে প্রবেশের অনুমতি নেই
                </h2>
                <p className="mt-1.5 max-w-md font-bengali text-sm text-slate-600">
                  আপনার অ্যাকাউন্টে শুধুমাত্র নির্ধারিত মডিউলগুলোর অনুমতি দেওয়া হয়েছে। প্রয়োজনে সুপার অ্যাডমিনের সাথে যোগাযোগ করুন।
                </p>
                <Link to={fallbackPath} className="mt-5">
                  <Button className="gap-2 rounded-xl">
                    <ArrowLeft className="h-4 w-4" />
                    <span>অনুমোদিত পেজে ফিরে যান</span>
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
