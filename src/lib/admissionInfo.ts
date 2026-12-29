import { supabase, logAdminActivity, ensureSupabaseAdminAuth } from "@/lib/supabase/client";
import type { FeeStructureItem, AdmissionRuleItem } from "@/types/cms";

export type { FeeStructureItem, AdmissionRuleItem };

const FEES_CACHE_KEY = "oasis_admission_fees_cache_v1";
const RULES_CACHE_KEY = "oasis_admission_rules_cache_v1";

export const defaultFeeItems: FeeStructureItem[] = [
  {
    id: "fee-tuition-day",
    type_bn: "মাসিক টিউশন (অনাবাসিক)",
    type_en: "Monthly Tuition (Non-residential)",
    amount_bn: "৳১,০০০ — ৳২,৫০০",
    amount_en: "৳1,000 — ৳2,500",
    note_bn: "ক্লাস অনুযায়ী",
    note_en: "Varies by class and grade",
    category: "tuition",
    highlight: false,
    order_index: 1,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-tuition-board",
    type_bn: "মাসিক টিউশন (আবাসিক)",
    type_en: "Monthly Tuition (Residential / Boarding)",
    amount_bn: "৳৫,০০০ — ৳৯,০০০",
    amount_en: "৳5,000 — ৳9,000",
    note_bn: "আবাসিক সুবিধাসহ",
    note_en: "Includes 3 wholesome meals & boarding",
    category: "tuition",
    highlight: true,
    order_index: 2,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-admission",
    type_bn: "ভর্তি ফি",
    type_en: "Admission Fee",
    amount_bn: "৳৩,০০০",
    amount_en: "৳3,000",
    note_bn: "এককালীন",
    note_en: "One-time at enrollment",
    category: "admission",
    highlight: false,
    order_index: 3,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-exam",
    type_bn: "পরীক্ষা ফি",
    type_en: "Exam Fee",
    amount_bn: "৳৮০ — ৳৫০০",
    amount_en: "৳80 — ৳500",
    note_bn: "প্রতি পরীক্ষায়, ক্লাস অনুযায়ী",
    note_en: "Per exam term, varies by class",
    category: "exam",
    highlight: false,
    order_index: 4,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "fee-other",
    type_bn: "অন্যান্য",
    type_en: "Other Expenses",
    amount_bn: "প্রযোজ্য",
    amount_en: "Applicable",
    note_bn: "বই, ড্রেস, পরিবহন",
    note_en: "Books, uniform dress, transportation",
    category: "other",
    highlight: false,
    order_index: 5,
    is_active: true,
    created_at: new Date().toISOString(),
  },
];

export const defaultAdmissionRules: AdmissionRuleItem[] = [
  {
    id: "rule-exam",
    rule_bn: "শিক্ষার্থীকে অবশ্যই ভর্তি পরীক্ষায় উত্তীর্ণ হতে হবে",
    rule_en: "Student must pass the mandatory admission test",
    type: "rule",
    is_required: true,
    order_index: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: "rule-cert",
    rule_bn: "পূর্ববর্তী শ্রেণির সনদপত্র প্রয়োজন (যদি থাকে)",
    rule_en: "Previous class certificate / transfer certificate required (if available)",
    type: "document",
    is_required: false,
    order_index: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: "rule-photo",
    rule_bn: "শিক্ষার্থীর ২ কপি পাসপোর্ট সাইজ ছবি",
    rule_en: "2 passport-size color photographs of the student",
    type: "document",
    is_required: true,
    order_index: 3,
    created_at: new Date().toISOString(),
  },
  {
    id: "rule-birth-cert",
    rule_bn: "জন্ম নিবন্ধন সনদের কপি",
    rule_en: "Copy of student's official digital birth certificate",
    type: "document",
    is_required: true,
    order_index: 4,
    created_at: new Date().toISOString(),
  },
  {
    id: "rule-guardian-nid",
    rule_bn: "অভিভাবকের জাতীয় পরিচয়পত্রের কপি ও ২ কপি পাসপোর্ট সাইজ ছবি",
    rule_en: "Copy of guardian's National ID (NID) and 2 passport-size photos",
    type: "document",
    is_required: true,
    order_index: 5,
    created_at: new Date().toISOString(),
  },
];

// Local cache helpers
const getCachedFees = (): FeeStructureItem[] => {
  if (typeof window === "undefined") return defaultFeeItems;
  try {
    const raw = localStorage.getItem(FEES_CACHE_KEY);
    if (!raw) {
      localStorage.setItem(FEES_CACHE_KEY, JSON.stringify(defaultFeeItems));
      return defaultFeeItems;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultFeeItems;
  } catch (err) {
    console.warn("Failed to read fees from cache:", err);
    return defaultFeeItems;
  }
};

const saveFeesToCache = (items: FeeStructureItem[]) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(FEES_CACHE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn("Failed to write fees to cache:", err);
  }
};

const getCachedRules = (): AdmissionRuleItem[] => {
  if (typeof window === "undefined") return defaultAdmissionRules;
  try {
    const raw = localStorage.getItem(RULES_CACHE_KEY);
    if (!raw) {
      localStorage.setItem(RULES_CACHE_KEY, JSON.stringify(defaultAdmissionRules));
      return defaultAdmissionRules;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultAdmissionRules;
  } catch (err) {
    console.warn("Failed to read admission rules from cache:", err);
    return defaultAdmissionRules;
  }
};

const saveRulesToCache = (items: AdmissionRuleItem[]) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RULES_CACHE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn("Failed to write admission rules to cache:", err);
  }
};

// ================= SUPABASE WRITE VERIFICATION HELPERS =================

interface DbErrorLike {
  code?: string;
  message?: string;
  details?: string;
}

const asDbError = (err: unknown): DbErrorLike => {
  if (err && typeof err === "object") return err as DbErrorLike;
  return { message: String(err ?? "Unknown database error") };
};

const isRlsOrAuthError = (err: unknown): boolean => {
  const e = asDbError(err);
  const text = `${e.message || ""} ${e.details || ""}`.toLowerCase();
  return (
    e.code === "42501" ||
    e.code === "PGRST301" ||
    text.includes("row-level security") ||
    text.includes("row level security") ||
    text.includes("permission denied") ||
    text.includes("jwt expired") ||
    text.includes("not authenticated")
  );
};

const isTableMissingError = (err: unknown): boolean => {
  const e = asDbError(err);
  const text = (e.message || "").toLowerCase();
  return (
    e.code === "PGRST205" ||
    e.code === "42P01" ||
    text.includes("could not find the table") ||
    (text.includes("relation") && text.includes("does not exist"))
  );
};

const formatDbErrorDetails = (err: unknown): string => {
  const e = asDbError(err);
  const parts: string[] = [];
  if (e.code) parts.push(`code=${e.code}`);
  if (e.message) parts.push(`message=${e.message}`);
  if (e.details) parts.push(`details=${e.details}`);
  return parts.length > 0
    ? `(Supabase: ${parts.join(" | ")})`
    : "(Supabase: কোনো error.code/error.message পাওয়া যায়নি)";
};

const buildWriteError = (
  err: unknown,
  opts: { itemLabel: string; action: string; table: string }
): Error => {
  const e = asDbError(err);
  const prefix = opts.action ? `${opts.itemLabel} ${opts.action}` : opts.itemLabel;
  const details = formatDbErrorDetails(e);
  if (isTableMissingError(e)) {
    return new Error(
      `${prefix} ব্যর্থ: ডেটাবেজে '${opts.table}' টেবিলটি তৈরি নেই বা PostgREST স্কিমা ক্যাশে নেই। ` +
        `.env-এর VITE_SUPABASE_URL (gzxyrfkmkzbehxtehbwn.supabase.co) প্রজেক্টে SQL রান হয়েছে কি না যাচাই করুন, অথবা Supabase Dashboard → SQL Editor-এ 'supabase_admission_info_setup.sql' রান করুন। ${details}`
    );
  }
  if (isRlsOrAuthError(e)) {
    return new Error(
      `${prefix} ব্যর্থ: ডেটাবেজ অনুমতি (RLS পলিসি / অ্যাডমিন সেশন) প্রত্যাখ্যান করেছে। ` +
        `'${opts.table}' টেবিলে authenticated অ্যাডমিনের জন্য INSERT/UPDATE পলিসি সক্রিয় করুন এবং অ্যাডমিন প্যানেলে পুনরায় লগইন করুন। ${details}`
    );
  }
  return new Error(`${prefix} ডেটাবেজে ব্যর্থ হয়েছে: ${details}`);
};

const toOrderIndex = (value: unknown, fallback: number): number => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
};

/**
 * Executes a Supabase write after ensuring an authenticated admin session.
 * Retries once with a fresh login when RLS/auth rejects the request or silently
 * filters out rows (0 rows returned without error). Never swallows DB errors.
 */
const runAdminWrite = async (
  run: () => PromiseLike<{ data: unknown[] | null; error: unknown }>,
  options: { retryOnEmpty?: boolean } = { retryOnEmpty: true }
): Promise<unknown[] | null> => {
  try {
    await ensureSupabaseAdminAuth();
  } catch (err) {
    console.warn("ensureSupabaseAdminAuth warning:", err);
  }

  let result = await run();
  const zeroRows = !result.error && Array.isArray(result.data) && result.data.length === 0;

  if (isRlsOrAuthError(result.error) || (options.retryOnEmpty && zeroRows)) {
    try {
      const refreshed = await ensureSupabaseAdminAuth(true);
      if (refreshed || isRlsOrAuthError(result.error)) {
        result = await run();
      }
    } catch (err) {
      console.warn("Retry with refreshed admin session failed:", err);
    }
  }

  if (result.error) {
    throw result.error;
  }
  return result.data;
};

const mapFeeRow = (item: Record<string, unknown>, idx = 0): FeeStructureItem => ({
  id: String(item.id ?? `fee-${idx}`),
  type_bn: String(item.type_bn ?? ""),
  type_en: String(item.type_en ?? ""),
  amount_bn: String(item.amount_bn ?? ""),
  amount_en: String(item.amount_en ?? ""),
  note_bn: String(item.note_bn ?? ""),
  note_en: String(item.note_en ?? ""),
  category: (item.category as FeeStructureItem["category"]) || "tuition",
  highlight: Boolean(item.highlight),
  order_index: item.order_index != null ? Number(item.order_index) : idx + 1,
  is_active: Boolean(item.is_active ?? true),
  created_at: item.created_at ? String(item.created_at) : undefined,
  updated_at: item.updated_at ? String(item.updated_at) : undefined,
});

const mapRuleRow = (item: Record<string, unknown>, idx = 0): AdmissionRuleItem => ({
  id: String(item.id ?? `rule-${idx}`),
  rule_bn: String(item.rule_bn ?? ""),
  rule_en: String(item.rule_en ?? ""),
  type: (item.type as AdmissionRuleItem["type"]) || "rule",
  is_required: Boolean(item.is_required ?? true),
  order_index: item.order_index != null ? Number(item.order_index) : idx + 1,
  created_at: item.created_at ? String(item.created_at) : undefined,
  updated_at: item.updated_at ? String(item.updated_at) : undefined,
});

// ================= FEE ITEMS API =================

export async function getFeeItems(): Promise<FeeStructureItem[]> {
  try {
    const { data, error } = await supabase
      .from("fee_structures")
      .select("*")
      .order("order_index", { ascending: true });

    if (error) {
      console.warn("Failed to fetch fee items from Supabase:", error.code, error.message);
      return getCachedFees();
    }

    if (data) {
      const mapped: FeeStructureItem[] = data.map((item, idx) => mapFeeRow(item, idx));
      saveFeesToCache(mapped);
      return mapped;
    }

    return getCachedFees();
  } catch (err) {
    console.warn("Using fallback cached fee items:", err);
    return getCachedFees();
  }
}

export async function saveFeeItem(
  item: Omit<FeeStructureItem, "id" | "created_at" | "updated_at"> & { id?: string }
): Promise<FeeStructureItem> {
  const cleanId = item.id ? String(item.id).trim() : "";
  const isEditing = Boolean(cleanId);
  const targetId = isEditing ? cleanId : `fee-${Date.now()}`;
  const current = getCachedFees();
  const nowIso = new Date().toISOString();

  const typeBn = String(item.type_bn ?? "").trim();
  const amountBn = String(item.amount_bn ?? "").trim();
  if (!typeBn || !amountBn) {
    throw new Error("ফি ধরন এবং পরিমাণ আবশ্যক — খালি রাখা যাবে না।");
  }

  // Payload keys & types strictly match public.fee_structures columns
  const dbPayload = {
    type_bn: typeBn,
    type_en: String(item.type_en ?? "").trim(),
    amount_bn: amountBn,
    amount_en: String(item.amount_en ?? "").trim(),
    note_bn: String(item.note_bn ?? "").trim(),
    note_en: String(item.note_en ?? "").trim(),
    category: item.category || "tuition",
    highlight: Boolean(item.highlight),
    order_index: toOrderIndex(item.order_index, current.length + 1),
    is_active: Boolean(item.is_active ?? true),
    updated_at: nowIso,
  };

  let rows: unknown[] | null = null;
  try {
    rows = isEditing
      ? await runAdminWrite(
          () =>
            supabase
              .from("fee_structures")
              .update(dbPayload)
              .eq("id", targetId)
              .select(),
          { retryOnEmpty: true }
        )
      : await runAdminWrite(
          () =>
            supabase
              .from("fee_structures")
              .insert([{ id: targetId, ...dbPayload, created_at: nowIso }])
              .select(),
          { retryOnEmpty: false }
        );
  } catch (err) {
    console.error("Supabase fee write failed:", err);
    throw buildWriteError(err, { itemLabel: "ফি তথ্য", action: "সংরক্ষণ", table: "fee_structures" });
  }

  if (!rows || rows.length === 0) {
    throw new Error(
      isEditing
        ? `ফি তথ্য আপডেট হয়নি: ডেটাবেজে "${targetId}" আইডির কোনো সারি পরিবর্তিত হয়নি (0 rows)। আইটেমটি ডেটাবেজে নেই অথবা RLS পলিসি আপডেট ব্লক করেছে। কোনো পরিবর্তন সংরক্ষিত হয়নি।`
        : "নতুন ফি সংরক্ষিত হয়নি: ডেটাবেজে ০টি সারি যুক্ত হয়েছে (0 rows)। RLS INSERT পলিসি যাচাই করুন।"
    );
  }

  const saved = mapFeeRow(rows[0] as Record<string, unknown>, dbPayload.order_index - 1);

  // Update local cache only AFTER database confirmed the write
  const latest = getCachedFees();
  const updatedList = (
    latest.some((c) => c.id === saved.id)
      ? latest.map((c) => (c.id === saved.id ? saved : c))
      : [...latest, saved]
  ).sort((a, b) => a.order_index - b.order_index);
  saveFeesToCache(updatedList);

  try {
    await logAdminActivity(
      isEditing ? "UPDATE" : "CREATE",
      "fee_structures",
      `${isEditing ? "Updated" : "Added"} fee: ${saved.type_bn}`
    );
  } catch (err) {
    console.warn("Activity log failed (fee already saved in DB):", err);
  }

  return saved;
}

export async function deleteFeeItem(id: string): Promise<void> {
  const targetId = String(id ?? "").trim();
  if (!targetId) {
    throw new Error("মুছে ফেলার জন্য বৈধ আইডি প্রয়োজন।");
  }
  const current = getCachedFees();
  const deletedItem = current.find((c) => c.id === targetId);

  let rows: unknown[] | null = null;
  try {
    rows = await runAdminWrite(
      () => supabase.from("fee_structures").delete().eq("id", targetId).select(),
      { retryOnEmpty: true }
    );
  } catch (err) {
    console.error("Supabase fee delete failed:", err);
    throw buildWriteError(err, { itemLabel: "ফি তথ্য", action: "মুছে ফেলা", table: "fee_structures" });
  }

  if (!rows || rows.length === 0) {
    throw new Error(
      "ডেটাবেজ থেকে ফি মুছে ফেলা হয়নি (0 rows)। আইটেমটি ইতিমধ্যে মুছে গেছে অথবা RLS DELETE পলিসি ব্লক করেছে।"
    );
  }

  saveFeesToCache(current.filter((c) => c.id !== targetId));

  try {
    await logAdminActivity(
      "DELETE",
      "fee_structures",
      `Deleted fee item: ${deletedItem?.type_bn || targetId}`
    );
  } catch (err) {
    console.warn("Activity log failed (fee already deleted in DB):", err);
  }
}

// ================= ADMISSION RULES & DOCUMENTS API =================

export async function getAdmissionRules(): Promise<AdmissionRuleItem[]> {
  try {
    const { data, error } = await supabase
      .from("admission_rules")
      .select("*")
      .order("order_index", { ascending: true });

    if (error) {
      console.warn("Failed to fetch admission rules from Supabase:", error.code, error.message);
      return getCachedRules();
    }

    if (data) {
      const mapped: AdmissionRuleItem[] = data.map((item, idx) => mapRuleRow(item, idx));
      saveRulesToCache(mapped);
      return mapped;
    }

    return getCachedRules();
  } catch (err) {
    console.warn("Using fallback cached admission rules:", err);
    return getCachedRules();
  }
}

export async function saveAdmissionRule(
  item: Omit<AdmissionRuleItem, "id" | "created_at" | "updated_at"> & { id?: string }
): Promise<AdmissionRuleItem> {
  const cleanId = item.id ? String(item.id).trim() : "";
  const isEditing = Boolean(cleanId);
  const targetId = isEditing ? cleanId : `rule-${Date.now()}`;
  const current = getCachedRules();
  const nowIso = new Date().toISOString();

  const ruleBn = String(item.rule_bn ?? "").trim();
  if (!ruleBn) {
    throw new Error("নিয়ম/ডকুমেন্টের বিবরণ আবশ্যক — খালি রাখা যাবে না।");
  }

  // Payload keys & types strictly match public.admission_rules columns
  const dbPayload = {
    rule_bn: ruleBn,
    rule_en: String(item.rule_en ?? "").trim(),
    type: item.type || "rule",
    is_required: Boolean(item.is_required ?? true),
    order_index: toOrderIndex(item.order_index, current.length + 1),
    updated_at: nowIso,
  };

  let rows: unknown[] | null = null;
  try {
    rows = isEditing
      ? await runAdminWrite(
          () =>
            supabase
              .from("admission_rules")
              .update(dbPayload)
              .eq("id", targetId)
              .select(),
          { retryOnEmpty: true }
        )
      : await runAdminWrite(
          () =>
            supabase
              .from("admission_rules")
              .insert([{ id: targetId, ...dbPayload, created_at: nowIso }])
              .select(),
          { retryOnEmpty: false }
        );
  } catch (err) {
    console.error("Supabase admission rule write failed:", err);
    throw buildWriteError(err, { itemLabel: "নিয়ম/ডকুমেন্ট", action: "সংরক্ষণ", table: "admission_rules" });
  }

  if (!rows || rows.length === 0) {
    throw new Error(
      isEditing
        ? `নিয়ম/ডকুমেন্ট আপডেট হয়নি: ডেটাবেজে "${targetId}" আইডির কোনো সারি পরিবর্তিত হয়নি (0 rows)। আইটেমটি ডেটাবেজে নেই অথবা RLS পলিসি আপডেট ব্লক করেছে। কোনো পরিবর্তন সংরক্ষিত হয়নি।`
        : "নতুন নিয়ম/ডকুমেন্ট সংরক্ষিত হয়নি: ডেটাবেজে ০টি সারি যুক্ত হয়েছে (0 rows)। RLS INSERT পলিসি যাচাই করুন।"
    );
  }

  const saved = mapRuleRow(rows[0] as Record<string, unknown>, dbPayload.order_index - 1);

  // Update local cache only AFTER database confirmed the write
  const latest = getCachedRules();
  const updatedList = (
    latest.some((c) => c.id === saved.id)
      ? latest.map((c) => (c.id === saved.id ? saved : c))
      : [...latest, saved]
  ).sort((a, b) => a.order_index - b.order_index);
  saveRulesToCache(updatedList);

  try {
    await logAdminActivity(
      isEditing ? "UPDATE" : "CREATE",
      "admission_rules",
      `${isEditing ? "Updated" : "Added"} admission rule: ${saved.rule_bn.slice(0, 30)}...`
    );
  } catch (err) {
    console.warn("Activity log failed (rule already saved in DB):", err);
  }

  return saved;
}

export async function deleteAdmissionRule(id: string): Promise<void> {
  const targetId = String(id ?? "").trim();
  if (!targetId) {
    throw new Error("মুছে ফেলার জন্য বৈধ আইডি প্রয়োজন।");
  }
  const current = getCachedRules();
  const deletedItem = current.find((c) => c.id === targetId);

  let rows: unknown[] | null = null;
  try {
    rows = await runAdminWrite(
      () => supabase.from("admission_rules").delete().eq("id", targetId).select(),
      { retryOnEmpty: true }
    );
  } catch (err) {
    console.error("Supabase admission rule delete failed:", err);
    throw buildWriteError(err, { itemLabel: "নিয়ম/ডকুমেন্ট", action: "মুছে ফেলা", table: "admission_rules" });
  }

  if (!rows || rows.length === 0) {
    throw new Error(
      "ডেটাবেজ থেকে নিয়ম/ডকুমেন্ট মুছে ফেলা হয়নি (0 rows)। আইটেমটি ইতিমধ্যে মুছে গেছে অথবা RLS DELETE পলিসি ব্লক করেছে।"
    );
  }

  saveRulesToCache(current.filter((c) => c.id !== targetId));

  try {
    await logAdminActivity(
      "DELETE",
      "admission_rules",
      `Deleted admission rule: ${deletedItem?.rule_bn.slice(0, 30) || targetId}`
    );
  } catch (err) {
    console.warn("Activity log failed (rule already deleted in DB):", err);
  }
}

// ================= ADMISSION SCHEDULE & COUNTDOWN SETTINGS =================
export interface AdmissionScheduleSettings {
  deadlineTarget: string; // e.g. "2026-11-30T23:59:59"
  deadlineDateStrBn: string; // e.g. "৩০ নভেম্বর ২০২৬ (রাত ১১:৫৯)"
  deadlineDateStrEn: string; // e.g. "30 November 2026 (11:59 PM)"
  examTarget: string; // e.g. "2026-12-05T09:00:00"
  examDateStrBn: string; // e.g. "০৫ ডিসেম্বর ২০২৬ (শনিবার, সকাল ৯:০০)"
  examDateStrEn: string; // e.g. "05 December 2026 (Saturday, 9:00 AM)"
  sessionYearBn: string; // e.g. "২০২৬-২০২৭"
  sessionYearEn: string; // e.g. "2026-2027"
}

export const defaultAdmissionSchedule: AdmissionScheduleSettings = {
  deadlineTarget: "2026-11-30T23:59:59",
  deadlineDateStrBn: "৩০ নভেম্বর ২০২৬ (রাত ১১:৫৯)",
  deadlineDateStrEn: "30 November 2026 (11:59 PM)",
  examTarget: "2026-12-05T09:00:00",
  examDateStrBn: "০৫ ডিসেম্বর ২০২৬ (শনিবার, সকাল ৯:০০)",
  examDateStrEn: "05 December 2026 (Saturday, 9:00 AM)",
  sessionYearBn: "২০২৬-২০২৭",
  sessionYearEn: "2026-2027",
};

const SCHEDULE_CACHE_KEY = "annoor_admission_schedule_cache_v1";

export function getAdmissionSchedule(): AdmissionScheduleSettings {
  if (typeof window === "undefined") return defaultAdmissionSchedule;
  try {
    const raw = localStorage.getItem(SCHEDULE_CACHE_KEY);
    if (!raw) return defaultAdmissionSchedule;
    return { ...defaultAdmissionSchedule, ...JSON.parse(raw) };
  } catch {
    return defaultAdmissionSchedule;
  }
}

export function saveAdmissionSchedule(settings: AdmissionScheduleSettings): AdmissionScheduleSettings {
  if (typeof window !== "undefined") {
    localStorage.setItem(SCHEDULE_CACHE_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent("admission_schedule_updated", { detail: settings }));
  }
  return settings;
}
