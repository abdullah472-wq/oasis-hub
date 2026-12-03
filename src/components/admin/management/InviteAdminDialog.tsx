import { useState } from "react";
import { Loader2, UserPlus, Mail, User, Lock, Eye, EyeOff, Copy, Check, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase, createEphemeralSupabaseClient, logAdminActivity } from "@/lib/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import type { UserRole } from "@/types/cms";
import {
  ADMIN_PERMISSION_MODULES,
  saveAdminAllowedPaths,
  getCachedAdminProfiles,
  upsertCachedAdminProfile,
  saveLocalAdminCredentials,
} from "@/lib/adminPermissions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface InviteAdminDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const InviteAdminDialog = ({
  isOpen,
  onClose,
  onSuccess,
}: InviteAdminDialogProps) => {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    full_name: string;
    email: string;
    password: string;
    role: UserRole;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "editor" as UserRole,
  });
  const [selectedPaths, setSelectedPaths] = useState<string[]>([
    "/admin/dashboard",
    "/admin/tour",
    "/admin/notices",
    "/admin/admissions",
  ]);

  const handleClose = () => {
    setCreatedCredentials(null);
    setCopiedCreds(false);
    setFormData({ full_name: "", email: "", password: "", role: "editor" });
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.full_name.trim() || !formData.email.trim() || !formData.password.trim()) {
      toast.error(t("নাম, ইমেইল ও পাসওয়ার্ড সবগুলো ফিল্ড পূরণ করুন", "Please fill in name, email and password"));
      return;
    }

    if (formData.password.trim().length < 6) {
      toast.error(t("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে", "Password must be at least 6 characters"));
      return;
    }

    try {
      setLoading(true);

      // Check if user already exists in profiles or local cache
      const normalizedEmail = formData.email.trim().toLowerCase();
      const cachedProfiles = getCachedAdminProfiles();
      if (cachedProfiles.some((p) => p.email.toLowerCase() === normalizedEmail)) {
        toast.error(t("এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে", "An account with this email already exists"));
        setLoading(false);
        return;
      }

      try {
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("id")
          .eq("email", normalizedEmail)
          .maybeSingle();

        if (existingProfile) {
          toast.error(t("এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে", "An account with this email already exists"));
          setLoading(false);
          return;
        }
      } catch {
        // Offline fallback
      }

      const cleanPassword = formData.password.trim();
      let newId: string = crypto.randomUUID();

      // 1. Try creating real Supabase Auth user using ephemeral client (keeps current Super Admin logged in)
      try {
        const ephemeral = createEphemeralSupabaseClient();
        const { data: signUpData, error: signUpError } = await ephemeral.auth.signUp({
          email: normalizedEmail,
          password: cleanPassword,
          options: {
            data: {
              full_name: formData.full_name.trim(),
              role: formData.role,
            },
          },
        });
        if (!signUpError && signUpData?.user?.id) {
          newId = signUpData.user.id;
        } else if (signUpError) {
          console.warn("Supabase signUp note (using local instant auth):", signUpError.message);
        }
      } catch (err) {
        console.warn("Supabase signUp unreachable, using local instant auth:", err);
      }

      const nowIso = new Date().toISOString();
      const newProfile = {
        id: newId,
        full_name: formData.full_name.trim(),
        email: normalizedEmail,
        role: formData.role,
        created_at: nowIso,
        updated_at: nowIso,
      };

      try {
        const { error } = await supabase.from("profiles").upsert([newProfile]);
        if (error) {
          console.warn("Profile insert note:", error);
        }
      } catch {
        // Offline fallback
      }

      upsertCachedAdminProfile(newProfile);
      saveLocalAdminCredentials({
        id: newId,
        email: normalizedEmail,
        password: cleanPassword,
        full_name: formData.full_name.trim(),
        role: formData.role,
      });

      if (formData.role === "editor") {
        saveAdminAllowedPaths(normalizedEmail, selectedPaths);
      }

      await logAdminActivity(
        "CREATE",
        "profiles",
        `নতুন অ্যাডমিন তৈরি: ${formData.full_name} (${normalizedEmail}) - Role: ${formData.role}`
      );

      toast.success(
        t(
          "নতুন অ্যাডমিন অ্যাকাউন্ট তৈরি হয়েছে! এখনই লগইন করতে পারবেন।",
          "New admin account created! Ready for instant login."
        )
      );

      onSuccess();
      setCreatedCredentials({
        full_name: formData.full_name.trim(),
        email: normalizedEmail,
        password: cleanPassword,
        role: formData.role,
      });
    } catch (err: any) {
      console.error("Error creating admin:", err);
      toast.error(err.message || t("অ্যাডমিন যোগ করতে সমস্যা হয়েছে", "Failed to add admin"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <UserPlus className="h-5 w-5 text-primary" />
            {createdCredentials
              ? t("অ্যাডমিন অ্যাকাউন্ট প্রস্তুত!", "Admin Account Ready!")
              : t("নতুন অ্যাডমিন তৈরি করুন", "Create New Admin")}
          </DialogTitle>
          <DialogDescription>
            {createdCredentials
              ? t(
                  "নিচের লগইন লিংক, ইমেইল ও পাসওয়ার্ড নতুন অ্যাডমিনকে পাঠিয়ে দিন।",
                  "Share the login link, email, and password below with the new admin."
                )
              : t(
                  "নতুন টিম মেম্বারকে ইমেইল, পাসওয়ার্ড ও পেজ পারমিশন প্রদান করুন",
                  "Set email, password, role, and page permissions for the new team member"
                )}
          </DialogDescription>
        </DialogHeader>

        {createdCredentials ? (
          <div className="space-y-4 py-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 text-xs text-slate-800">
              <div>
                <span className="text-slate-500">নাম:</span>{" "}
                <strong>{createdCredentials.full_name}</strong>
              </div>
              <div>
                <span className="text-slate-500">লগইন লিংক:</span>{" "}
                <strong className="font-mono text-emerald-700">
                  {typeof window !== "undefined" ? `${window.location.origin}/admin/login` : "/admin/login"}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">ইমেইল:</span>{" "}
                <strong className="font-mono">{createdCredentials.email}</strong>
              </div>
              <div>
                <span className="text-slate-500">পাসওয়ার্ড:</span>{" "}
                <strong className="font-mono text-rose-700">{createdCredentials.password}</strong>
              </div>
              <div>
                <span className="text-slate-500">রোল:</span>{" "}
                <strong className="uppercase">{createdCredentials.role}</strong>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() => {
                  const loginUrl =
                    typeof window !== "undefined" ? `${window.location.origin}/admin/login` : "/admin/login";
                  const msg =
                    `*আননূর মাদরাসা অ্যাডমিন প্যানেল লগইন তথ্য*\n` +
                    `নাম: ${createdCredentials.full_name}\n` +
                    `লগইন লিংক: ${loginUrl}\n` +
                    `ইমেইল: ${createdCredentials.email}\n` +
                    `পাসওয়ার্ড: ${createdCredentials.password}`;
                  navigator.clipboard.writeText(msg);
                  setCopiedCreds(true);
                  toast.success("লগইন লিংক ও পাসওয়ার্ড কপি করা হয়েছে!");
                }}
              >
                {copiedCreds ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedCreds ? "কপি হয়েছে!" : "লগইন তথ্য কপি করুন"}</span>
              </Button>
              <Button type="button" variant="outline" onClick={handleClose}>
                বন্ধ করুন
              </Button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Full Name */}
          <div className="space-y-1.5">
            <Label htmlFor="admin_name" className="font-semibold">
              {t("পূর্ণ নাম *", "Full Name *")}
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="admin_name"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                placeholder={t("যেমন: মুফতি আব্দুল্লাহ", "e.g. Mufti Abdullah")}
                className="pl-9"
                required
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="admin_email" className="font-semibold">
              {t("অফিসিয়াল ইমেইল *", "Official Email *")}
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="admin_email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="admin@annoor.edu.bd"
                className="pl-9"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="admin_password" className="font-semibold">
                {t("লগইন পাসওয়ার্ড *", "Login Password *")}
              </Label>
              <button
                type="button"
                onClick={() =>
                  setFormData({
                    ...formData,
                    password: `Annoor@${Math.floor(1000 + Math.random() * 9000)}`,
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
              >
                <KeyRound className="h-3 w-3" />
                <span>{t("অটো পাসওয়ার্ড", "Auto Generate")}</span>
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="admin_password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder={t("কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড", "Minimum 6 characters")}
                className="pl-9 pr-9 font-mono"
                minLength={6}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Role */}
          <div className="space-y-1.5">
            <Label className="font-semibold">{t("অ্যাডমিন রোল (Role) *", "Admin Role *")}</Label>
            <Select
              value={formData.role}
              onValueChange={(val: UserRole) => setFormData({ ...formData, role: val })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="editor">
                  <div className="flex flex-col text-left">
                    <span className="font-medium text-blue-600">{t("কনটেন্ট এডিটর (Editor)", "Content Editor")}</span>
                    <span className="text-xs text-muted-foreground">
                      {t("নোটিশ, মিডিয়া ও ওয়েবসাইট কনটেন্ট সম্পাদনার অধিকার", "Edit notices, media, and site content")}
                    </span>
                  </div>
                </SelectItem>
                <SelectItem value="super_admin">
                  <div className="flex flex-col text-left">
                    <span className="font-medium text-purple-600">{t("সুপার অ্যাডমিন (Super Admin)", "Super Admin")}</span>
                    <span className="text-xs text-muted-foreground">
                      {t("সকল সেটিংস, নিরাপত্তা ও অ্যাডমিন নিয়ন্ত্রণের পূর্ণ অধিকার", "Full access to settings, security, and user roles")}
                    </span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Module Permissions for Editor */}
          {formData.role === "editor" && (
            <div className="space-y-2 rounded-xl border border-border/70 bg-muted/20 p-3">
              <Label className="text-xs font-bold">
                {t("অনুমোদিত মডিউল / পেজসমূহ (যেমন: tour-2026):", "Allowed Pages / Modules:")}
              </Label>
              <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                {ADMIN_PERMISSION_MODULES.map((mod) => {
                  const checked = selectedPaths.includes(mod.path);
                  return (
                    <label
                      key={mod.key}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] cursor-pointer transition-colors ${
                        checked
                          ? "bg-primary/10 border-primary/40 font-semibold text-foreground"
                          : "bg-background border-border/60 text-muted-foreground"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={mod.path === "/admin/dashboard"}
                        onChange={() =>
                          setSelectedPaths((prev) =>
                            prev.includes(mod.path)
                              ? prev.filter((p) => p !== mod.path)
                              : [...prev, mod.path]
                          )
                        }
                        className="rounded accent-primary"
                      />
                      <span className="truncate">{t(mod.titleBn, mod.titleEn)}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={handleClose} disabled={loading}>
              {t("বাতিল", "Cancel")}
            </Button>
            <Button type="submit" disabled={loading} className="gap-2 bg-primary">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("অ্যাকাউন্ট তৈরি করুন", "Create Admin")}
            </Button>
          </DialogFooter>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
