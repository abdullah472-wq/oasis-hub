import { useState, useEffect } from "react";
import { ShieldCheck, CheckCircle2, RotateCw, Save, Bus, Lock } from "lucide-react";
import { toast } from "sonner";
import { supabase, logAdminActivity } from "@/lib/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import type { Profile } from "@/types/cms";
import {
  ADMIN_PERMISSION_MODULES,
  getAdminAllowedPaths,
  saveAdminAllowedPaths,
  getCachedAdminProfiles,
  saveAdminProfilesToCache,
  upsertCachedAdminProfile,
  updateLocalAdminRole,
} from "@/lib/adminPermissions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const AdminPermissionsManager = () => {
  const { t } = useLanguage();
  const { profile: currentProfile } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<string>("");
  const [allowedPaths, setAllowedPaths] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProfiles = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      let list: Profile[] = [];
      if (!error && Array.isArray(data) && data.length > 0) {
        list = data as Profile[];
        const cached = getCachedAdminProfiles(currentProfile);
        for (const c of cached) {
          if (!list.some((r) => r.email.toLowerCase() === c.email.toLowerCase())) {
            list.push(c as Profile);
          }
        }
        saveAdminProfilesToCache(list);
      } else {
        list = getCachedAdminProfiles(currentProfile) as Profile[];
      }

      setProfiles(list);
      if (list.length > 0 && !selectedEmail) {
        const firstEditor = list.find((p) => p.role !== "super_admin") || list[0];
        setSelectedEmail(firstEditor.email);
        setAllowedPaths(getAdminAllowedPaths(firstEditor.email, firstEditor.role));
      }
    } catch (err) {
      console.warn("Could not load profiles, using cache:", err);
      const list = getCachedAdminProfiles(currentProfile) as Profile[];
      setProfiles(list);
      if (list.length > 0 && !selectedEmail) {
        const firstEditor = list.find((p) => p.role !== "super_admin") || list[0];
        setSelectedEmail(firstEditor.email);
        setAllowedPaths(getAdminAllowedPaths(firstEditor.email, firstEditor.role));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfiles();
    const handleSync = () => loadProfiles();
    window.addEventListener("admin_profiles_updated", handleSync);
    return () => window.removeEventListener("admin_profiles_updated", handleSync);
  }, [currentProfile?.email]);

  const selectedProfile = profiles.find((p) => p.email === selectedEmail);

  const handleSelectAdmin = (email: string) => {
    setSelectedEmail(email);
    const target = profiles.find((p) => p.email === email);
    setAllowedPaths(getAdminAllowedPaths(email, target?.role));
  };

  const togglePath = (path: string) => {
    if (path === "/admin/dashboard") return;
    setAllowedPaths((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  };

  const handleSavePermissions = async () => {
    if (!selectedEmail) return;
    saveAdminAllowedPaths(selectedEmail, allowedPaths);
    await logAdminActivity(
      "UPDATE",
      "profiles",
      `মডিউল পারমিশন আপডেট (${selectedEmail}): ${allowedPaths.length} টি পেজ`
    );
    toast.success(
      t(
        `"${selectedProfile?.full_name || selectedEmail}"-এর পেজ পারমিশন সংরক্ষিত হয়েছে!`,
        `Page permissions saved for ${selectedEmail}!`
      )
    );
  };

  return (
    <Card className="rounded-2xl border-border/80 bg-card shadow-xs">
      <CardHeader className="border-b border-border/60 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <span>{t("মডিউল ও পেজ পারমিশন কনফিগারেশন", "Module & Page Permissions")}</span>
            </CardTitle>
            <CardDescription className="text-xs mt-1">
              {t(
                "প্রতিটি অ্যাডমিন বা এডিটর কোন কোন পেজ (যেমন: শিক্ষা সফর ২০২৬ / tour-2026) দেখতে ও পরিচালনা করতে পারবেন তা নির্ধারণ করুন।",
                "Assign specific CMS modules and pages (including Tour 2026) to each admin user."
              )}
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadProfiles}
              disabled={loading}
              className="gap-1.5 text-xs rounded-xl"
            >
              <RotateCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>{t("রিফ্রেশ", "Refresh")}</span>
            </Button>
            <Button
              size="sm"
              onClick={handleSavePermissions}
              disabled={!selectedEmail || selectedProfile?.role === "super_admin"}
              className="gap-1.5 text-xs rounded-xl bg-primary"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t("পারমিশন সেভ করুন", "Save Permissions")}</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Select Admin User */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-muted/30 border border-border/60">
          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">
              {t("অ্যাডমিন / এডিটর নির্বাচন করুন:", "Select Admin User:")}
            </label>
            <p className="text-[11px] text-muted-foreground">
              {t(
                "সুপার অ্যাডমিনের সব পেজের পূর্ণ অনুমতি থাকে। এডিটরদের জন্য আলাদা পেজ নির্ধারণ করা যায়।",
                "Super Admins always have full access. Editors can be restricted to specific pages."
              )}
            </p>
          </div>

          <div className="w-full sm:w-80">
            <Select value={selectedEmail} onValueChange={handleSelectAdmin}>
              <SelectTrigger className="rounded-xl text-xs bg-background">
                <SelectValue placeholder={t("অ্যাডমিন বেছে নিন...", "Select admin...")} />
              </SelectTrigger>
              <SelectContent>
                {profiles.map((p) => (
                  <SelectItem key={p.id} value={p.email}>
                    {p.full_name} ({p.role === "super_admin" ? "Super Admin" : "Editor"})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {selectedProfile?.role === "super_admin" && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs">
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-purple-600 shrink-0" />
              <span>
                <strong>{selectedProfile.full_name}</strong> একজন <strong>Super Admin</strong> — তার জন্য সকল {ADMIN_PERMISSION_MODULES.length}টি মডিউল স্বয়ংক্রিয়ভাবে সক্রিয় রয়েছে।
              </span>
            </div>
            {selectedProfile.email.toLowerCase() !== "abdullahalmamon472@gmail.com" &&
              currentProfile?.email.toLowerCase() !== selectedProfile.email.toLowerCase() && (
                <Button
                  size="sm"
                  variant="outline"
                  className="bg-white border-purple-300 text-purple-800 hover:bg-purple-100 text-xs shrink-0"
                  onClick={async () => {
                    try {
                      await supabase
                        .from("profiles")
                        .update({ role: "editor", updated_at: new Date().toISOString() })
                        .eq("id", selectedProfile.id);
                    } catch {
                      // cache fallback
                    }
                    upsertCachedAdminProfile({
                      ...selectedProfile,
                      role: "editor",
                      updated_at: new Date().toISOString(),
                    });
                    updateLocalAdminRole(selectedProfile.email, "editor");
                    setProfiles((prev) =>
                      prev.map((p) =>
                        p.email === selectedProfile.email ? { ...p, role: "editor" } : p
                      )
                    );
                    toast.success(`"${selectedProfile.full_name}"-কে এডিটর রোলে পরিবর্তন করা হয়েছে! এখন পছন্দের পেজ সিলেক্ট করে সেভ করুন।`);
                  }}
                >
                  এডিটর বানিয়ে পারমিশন সেট করুন
                </Button>
              )}
          </div>
        )}

        {/* Modules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {ADMIN_PERMISSION_MODULES.map((mod) => {
            const isSuperAdmin = selectedProfile?.role === "super_admin";
            const isChecked = isSuperAdmin || allowedPaths.includes(mod.path);
            const isTour = mod.key === "tour-2026";

            return (
              <div
                key={mod.key}
                onClick={() => !isSuperAdmin && togglePath(mod.path)}
                className={`flex items-start justify-between gap-3 p-3.5 rounded-2xl border transition-all ${
                  isSuperAdmin ? "opacity-80 cursor-default" : "cursor-pointer hover:border-primary/50"
                } ${
                  isChecked
                    ? isTour
                      ? "bg-emerald-50/70 border-emerald-300 shadow-xs"
                      : "bg-primary/5 border-primary/30"
                    : "bg-background border-border/70"
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {isTour && <Bus className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
                    <span className="text-xs font-bold text-foreground truncate">
                      {t(mod.titleBn, mod.titleEn)}
                    </span>
                    {isTour && (
                      <Badge className="bg-emerald-600 text-white text-[9px] px-1.5 py-0">
                        tour-2026
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    {mod.descriptionBn}
                  </p>
                  <span className="inline-block text-[10px] font-mono text-muted-foreground/70">
                    {mod.path}
                  </span>
                </div>

                <Switch
                  checked={isChecked}
                  disabled={isSuperAdmin || mod.path === "/admin/dashboard"}
                  onCheckedChange={() => !isSuperAdmin && togglePath(mod.path)}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            );
          })}
        </div>

        {currentProfile?.role !== "super_admin" && (
          <p className="text-[11px] text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
            ⚠️ শুধুমাত্র Super Admin অন্য অ্যাডমিনদের মডিউল পারমিশন পরিবর্তন করতে পারবেন।
          </p>
        )}
      </CardContent>
    </Card>
  );
};
