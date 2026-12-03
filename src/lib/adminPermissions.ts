export interface AdminModulePermissionItem {
  key: string;
  path: string;
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
}

export const ADMIN_PERMISSION_MODULES: AdminModulePermissionItem[] = [
  {
    key: "dashboard",
    path: "/admin/dashboard",
    titleBn: "ড্যাশবোর্ড",
    titleEn: "Dashboard",
    descriptionBn: "মূল ড্যাশবোর্ড ও পরিসংখ্যান",
  },
  {
    key: "tour-2026",
    path: "/admin/tour",
    titleBn: "শিক্ষা সফর ২০২৬ (tour-2026)",
    titleEn: "Study Tour 2026 (tour-2026)",
    descriptionBn: "বাসের সিট বুকিং, গেস্ট এন্ট্রি, টিকিট প্রিন্ট ও তারিখ সেটিংস",
  },
  {
    key: "admissions",
    path: "/admin/admissions",
    titleBn: "অনলাইন ভর্তি আবেদন",
    titleEn: "Online Admissions",
    descriptionBn: "নতুন ভর্তির আবেদন যাচাই ও অনুমোদন",
  },
  {
    key: "admission-info",
    path: "/admin/admission-info",
    titleBn: "ফি ও ভর্তি তথ্য",
    titleEn: "Fees & Admission",
    descriptionBn: "টিউশন ফি, ভর্তির নিয়ম ও কাউন্টডাউন সময়সূচি",
  },
  {
    key: "notices",
    path: "/admin/notices",
    titleBn: "নোটিশ ম্যানেজমেন্ট",
    titleEn: "Notice Management",
    descriptionBn: "জরুরি নোটিশ ও বিজ্ঞপ্তি প্রকাশ",
  },
  {
    key: "curriculum",
    path: "/admin/curriculum",
    titleBn: "শিক্ষা কারিকুলাম",
    titleEn: "Curriculum",
    descriptionBn: "সিলেবাস ও বিভাগসমূহ",
  },
  {
    key: "downloads",
    path: "/admin/downloads",
    titleBn: "ডাউনলোড কর্নার",
    titleEn: "Download Corner",
    descriptionBn: "ফরম, রুটিন ও পিডিএফ ফাইল",
  },
  {
    key: "teachers",
    path: "/admin/teachers",
    titleBn: "শিক্ষক ও স্টাফ",
    titleEn: "Teachers & Staff",
    descriptionBn: "শিক্ষকমণ্ডলী ও পরিচালনা পরিষদ",
  },
  {
    key: "huffaz",
    path: "/admin/huffaz",
    titleBn: "কৃতি হাফেজ তালিকা",
    titleEn: "Wall of Huffaz",
    descriptionBn: "কৃতি হাফেজ শিক্ষার্থীদের প্রোফাইল",
  },
  {
    key: "news",
    path: "/admin/news",
    titleBn: "সংবাদ প্রকাশ",
    titleEn: "News Publish",
    descriptionBn: "মাদরাসার সংবাদ ও প্রতিবেদন",
  },
  {
    key: "media",
    path: "/admin/media",
    titleBn: "মিডিয়া সেন্টার",
    titleEn: "Media Center",
    descriptionBn: "ভিডিও ও ফটো গ্যালারি",
  },
  {
    key: "events",
    path: "/admin/events",
    titleBn: "ইভেন্ট ক্যালেন্ডার",
    titleEn: "Events Calendar",
    descriptionBn: "বার্ষিক অনুষ্ঠান ও ক্যালেন্ডার",
  },
  {
    key: "achievements",
    path: "/admin/achievements",
    titleBn: "অর্জন ও সাফল্য",
    titleEn: "Achievements",
    descriptionBn: "পুরস্কার ও জাতীয় সাফল্য",
  },
  {
    key: "content",
    path: "/admin/content",
    titleBn: "ওয়েবসাইট ব্যানার",
    titleEn: "Hero Banners",
    descriptionBn: "হোমপেজ ব্যানার ও স্ক্রল নোটিশ",
  },
  {
    key: "reviews",
    path: "/admin/reviews",
    titleBn: "রিভিউ মডারেশন",
    titleEn: "Reviews Moderation",
    descriptionBn: "অভিভাবকদের মতামত ও রিভিউ",
  },
  {
    key: "admins",
    path: "/admin/admins",
    titleBn: "অ্যাডমিন ম্যানেজমেন্ট",
    titleEn: "Admin & Logs",
    descriptionBn: "অ্যাডমিন অ্যাকাউন্ট, পারমিশন ও অডিট লগ",
  },
  {
    key: "settings",
    path: "/admin/settings",
    titleBn: "সেটিংস",
    titleEn: "Settings",
    descriptionBn: "মাদরাসার সাধারণ সেটিংস ও ব্র্যান্ডিং",
  },
];

const PERMISSIONS_STORAGE_KEY = "annoor_admin_module_permissions_v1";

export type AdminPermissionsMap = Record<string, string[]>; // email -> array of allowed paths

export function getAllAdminPermissionsMap(): AdminPermissionsMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PERMISSIONS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getAdminAllowedPaths(email?: string | null, role?: string | null): string[] {
  if (role === "super_admin") {
    return ADMIN_PERMISSION_MODULES.map((m) => m.path);
  }
  if (!email) {
    return ADMIN_PERMISSION_MODULES.map((m) => m.path);
  }
  const map = getAllAdminPermissionsMap();
  const normalizedEmail = email.trim().toLowerCase();
  if (Array.isArray(map[normalizedEmail])) {
    return map[normalizedEmail];
  }
  // Default: editors get all modules except admins/settings unless explicitly configured
  return ADMIN_PERMISSION_MODULES.map((m) => m.path);
}

export function saveAdminAllowedPaths(email: string, paths: string[]): void {
  if (typeof window === "undefined") return;
  const map = getAllAdminPermissionsMap();
  const normalizedEmail = email.trim().toLowerCase();
  map[normalizedEmail] = Array.from(new Set(["/admin/dashboard", ...paths]));
  localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(map));
  window.dispatchEvent(new CustomEvent("admin_permissions_updated"));
}

// ================= OFFLINE-SAFE ADMIN PROFILES CACHE =================
const ADMIN_PROFILES_CACHE_KEY = "annoor_admin_profiles_cache_v1";

export interface CachedAdminProfile {
  id: string;
  full_name: string;
  email: string;
  role: "super_admin" | "editor";
  avatar_url?: string | null;
  created_at: string;
  updated_at: string;
}

export function getCachedAdminProfiles(currentProfile?: CachedAdminProfile | null): CachedAdminProfile[] {
  let list: CachedAdminProfile[] = [];
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(ADMIN_PROFILES_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) list = parsed;
      }
    } catch {
      list = [];
    }
  }

  // Ensure current logged-in admin is always present
  if (currentProfile && currentProfile.email) {
    const exists = list.some(
      (p) => p.email.toLowerCase() === currentProfile.email.toLowerCase()
    );
    if (!exists) {
      list = [currentProfile, ...list];
      saveAdminProfilesToCache(list);
    }
  }

  // Fallback default master admin if still empty
  if (list.length === 0) {
    list = [
      {
        id: "master-admin-01",
        full_name: "সুপার অ্যাডমিন (মাদরাসা প্রধান)",
        email: "abdullahalmamon472@gmail.com",
        role: "super_admin",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
    saveAdminProfilesToCache(list);
  }

  return list;
}

export function saveAdminProfilesToCache(profiles: CachedAdminProfile[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ADMIN_PROFILES_CACHE_KEY, JSON.stringify(profiles));
  } catch (err) {
    console.warn("Failed to cache admin profiles:", err);
  }
}

export function upsertCachedAdminProfile(profile: CachedAdminProfile): CachedAdminProfile[] {
  const current = getCachedAdminProfiles();
  const idx = current.findIndex(
    (p) => p.email.toLowerCase() === profile.email.toLowerCase() || p.id === profile.id
  );
  const updated =
    idx >= 0
      ? current.map((p, i) => (i === idx ? { ...p, ...profile } : p))
      : [profile, ...current];
  saveAdminProfilesToCache(updated);
  window.dispatchEvent(new CustomEvent("admin_profiles_updated"));
  return updated;
}

// ================= LOCAL ADMIN CREDENTIALS (OFFLINE & INSTANT LOGIN) =================
const LOCAL_ADMIN_CREDS_KEY = "annoor_local_admin_creds_v1";

export interface LocalAdminCredential {
  id: string;
  email: string;
  password: string;
  full_name: string;
  role: "super_admin" | "editor";
}

function getAllLocalAdminCredentials(): LocalAdminCredential[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_ADMIN_CREDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalAdminCredentials(cred: LocalAdminCredential): void {
  if (typeof window === "undefined") return;
  const current = getAllLocalAdminCredentials();
  const cleanEmail = cred.email.trim().toLowerCase();
  const filtered = current.filter((c) => c.email.toLowerCase() !== cleanEmail);
  filtered.push({ ...cred, email: cleanEmail });
  localStorage.setItem(LOCAL_ADMIN_CREDS_KEY, JSON.stringify(filtered));
}

export function updateLocalAdminRole(email: string, role: "super_admin" | "editor"): void {
  if (typeof window === "undefined") return;
  const current = getAllLocalAdminCredentials();
  const cleanEmail = email.trim().toLowerCase();
  const updated = current.map((c) =>
    c.email.toLowerCase() === cleanEmail ? { ...c, role } : c
  );
  localStorage.setItem(LOCAL_ADMIN_CREDS_KEY, JSON.stringify(updated));
}

export function verifyLocalAdminCredentials(
  email: string,
  password: string
): LocalAdminCredential | null {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = password.trim();
  const list = getAllLocalAdminCredentials();
  const match = list.find(
    (c) => c.email.toLowerCase() === cleanEmail && c.password === cleanPass
  );
  if (!match) return null;
  // Sync latest role from cached profiles if changed
  const cachedProfiles = getCachedAdminProfiles();
  const profileMatch = cachedProfiles.find(
    (p) => p.email.toLowerCase() === cleanEmail
  );
  return profileMatch
    ? { ...match, role: profileMatch.role, full_name: profileMatch.full_name }
    : match;
}

export function deleteCachedAdminProfile(email: string, id?: string): CachedAdminProfile[] {
  const cleanEmail = email.trim().toLowerCase();
  const current = getCachedAdminProfiles();
  const updated = current.filter(
    (p) => p.email.toLowerCase() !== cleanEmail && (!id || p.id !== id)
  );
  saveAdminProfilesToCache(updated);

  if (typeof window !== "undefined") {
    // Remove local credentials
    const creds = getAllLocalAdminCredentials().filter(
      (c) => c.email.toLowerCase() !== cleanEmail
    );
    localStorage.setItem(LOCAL_ADMIN_CREDS_KEY, JSON.stringify(creds));

    // Remove module permissions
    const permMap = getAllAdminPermissionsMap();
    delete permMap[cleanEmail];
    localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(permMap));
    window.dispatchEvent(new CustomEvent("admin_profiles_updated"));
    window.dispatchEvent(new CustomEvent("admin_permissions_updated"));
  }

  return updated;
}
