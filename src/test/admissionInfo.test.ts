import { describe, it, expect, beforeEach, vi } from "vitest";
import { supabase, ensureSupabaseAdminAuth, logAdminActivity } from "@/lib/supabase/client";
import {
  saveFeeItem,
  saveAdmissionRule,
  deleteFeeItem,
  getFeeItems,
  defaultFeeItems,
} from "@/lib/admissionInfo";

vi.mock("@/lib/supabase/client", () => ({
  supabase: {
    from: vi.fn(),
  },
  ensureSupabaseAdminAuth: vi.fn(),
  logAdminActivity: vi.fn(),
}));

interface MockResult {
  data: unknown;
  error: unknown;
}

const createChainBuilder = (result: MockResult) => {
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(() => builder),
    update: vi.fn(() => builder),
    insert: vi.fn(() => builder),
    delete: vi.fn(() => builder),
    then: (resolve: (value: MockResult) => unknown, reject?: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  };
  return builder;
};

const FEES_CACHE_KEY = "oasis_admission_fees_cache_v1";
const RULES_CACHE_KEY = "oasis_admission_rules_cache_v1";

const sampleFeeInput = {
  id: "fee-tuition-day",
  type_bn: "মাসিক টিউশন (আপডেটেড)",
  type_en: "Updated Tuition",
  amount_bn: "৳১,৫০০",
  amount_en: "৳1,500",
  note_bn: "নতুন নোট",
  note_en: "New note",
  category: "tuition" as const,
  highlight: true,
  order_index: 2,
  is_active: false,
};

describe("Admission Info persistence (fee_structures & admission_rules)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(ensureSupabaseAdminAuth).mockResolvedValue(true);
    vi.mocked(logAdminActivity).mockResolvedValue(undefined);
  });

  it("updates fee using .update().eq('id', id).select() with DB columns/types and updates cache on confirmed row", async () => {
    const dbRow = {
      id: "fee-tuition-day",
      ...sampleFeeInput,
      amount_bn: "৳১,৫০০",
      is_active: false,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-12-29T00:00:00Z",
    };
    const builder = createChainBuilder({ data: [dbRow], error: null });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    const saved = await saveFeeItem(sampleFeeInput);

    expect(supabase.from).toHaveBeenCalledWith("fee_structures");
    expect(builder.update).toHaveBeenCalledTimes(1);
    expect(builder.eq).toHaveBeenCalledWith("id", "fee-tuition-day");
    expect(builder.select).toHaveBeenCalled();

    const payload = builder.update.mock.calls[0][0] as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(
      [
        "type_bn", "type_en", "amount_bn", "amount_en",
        "note_bn", "note_en", "category", "highlight",
        "order_index", "is_active", "updated_at",
      ].sort()
    );
    expect(typeof payload.order_index).toBe("number");
    expect(payload.is_active).toBe(false);
    expect(payload.highlight).toBe(true);

    expect(saved.id).toBe("fee-tuition-day");
    expect(saved.is_active).toBe(false);
    expect(ensureSupabaseAdminAuth).toHaveBeenCalled();
    expect(logAdminActivity).toHaveBeenCalledTimes(1);

    const cached = JSON.parse(localStorage.getItem(FEES_CACHE_KEY) || "[]");
    expect(cached.find((c: { id: string }) => c.id === "fee-tuition-day").amount_bn).toBe("৳১,৫০০");
  });

  it("rejects on 0 rows updated and does NOT touch cache or show success side effects", async () => {
    localStorage.setItem(FEES_CACHE_KEY, JSON.stringify(defaultFeeItems));
    const beforeCache = localStorage.getItem(FEES_CACHE_KEY);

    // RLS silently filters UPDATE -> returns data: [], error: null
    const builder = createChainBuilder({ data: [], error: null });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    await expect(saveFeeItem(sampleFeeInput)).rejects.toThrow(/0 rows/);

    expect(builder.update).toHaveBeenCalled();
    expect(builder.select).toHaveBeenCalled();
    expect(localStorage.getItem(FEES_CACHE_KEY)).toBe(beforeCache);
    expect(logAdminActivity).not.toHaveBeenCalled();
  });

  it("rejects with RLS message when Supabase returns 42501 policy error", async () => {
    localStorage.setItem(FEES_CACHE_KEY, JSON.stringify(defaultFeeItems));
    const beforeCache = localStorage.getItem(FEES_CACHE_KEY);

    const builder = createChainBuilder({
      data: null,
      error: { code: "42501", message: "new row violates row-level security policy for table fee_structures" },
    });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    await expect(saveFeeItem(sampleFeeInput)).rejects.toThrow(
      /code=42501 \| message=new row violates row-level security policy for table fee_structures/
    );
    expect(localStorage.getItem(FEES_CACHE_KEY)).toBe(beforeCache);
    expect(logAdminActivity).not.toHaveBeenCalled();
  });

  it("rejects with clear SQL setup hint when table is missing (PGRST205)", async () => {
    const builder = createChainBuilder({
      data: null,
      error: {
        code: "PGRST205",
        message: "Could not find the table 'public.fee_structures' in the schema cache",
      },
    });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    await expect(saveFeeItem(sampleFeeInput)).rejects.toThrow(
      /code=PGRST205 \| message=Could not find the table 'public\.fee_structures' in the schema cache/
    );
    await expect(saveFeeItem(sampleFeeInput)).rejects.toThrow(/supabase_admission_info_setup\.sql/);
    expect(logAdminActivity).not.toHaveBeenCalled();
  });

  it("inserts new fee items via .insert().select() without overwriting id on edit", async () => {
    const newRow = {
      id: "fee-123456",
      type_bn: "নতুন ফি",
      type_en: "New Fee",
      amount_bn: "৳৫০০",
      amount_en: "৳500",
      note_bn: "",
      note_en: "",
      category: "other",
      highlight: false,
      order_index: 6,
      is_active: true,
      created_at: "2026-12-29T00:00:00Z",
      updated_at: "2026-12-29T00:00:00Z",
    };
    const builder = createChainBuilder({ data: [newRow], error: null });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    const saved = await saveFeeItem({
      type_bn: "নতুন ফি",
      type_en: "New Fee",
      amount_bn: "৳৫০০",
      amount_en: "৳500",
      note_bn: "",
      note_en: "",
      category: "other",
      highlight: false,
      order_index: 6,
      is_active: true,
    });

    expect(builder.insert).toHaveBeenCalledTimes(1);
    expect(builder.update).not.toHaveBeenCalled();
    expect(saved.id).toBe(newRow.id);
  });

  it("rejects deleteFeeItem when 0 rows are deleted and leaves cache intact", async () => {
    localStorage.setItem(FEES_CACHE_KEY, JSON.stringify(defaultFeeItems));
    const builder = createChainBuilder({ data: [], error: null });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    await expect(deleteFeeItem("missing-id")).rejects.toThrow(/0 rows/);
    expect(builder.delete).toHaveBeenCalled();
    expect(builder.select).toHaveBeenCalled();
    const cached = JSON.parse(localStorage.getItem(FEES_CACHE_KEY) || "[]");
    expect(cached).toHaveLength(defaultFeeItems.length);
  });

  it("updates admission rules/documents with matching columns and rejects on 0 rows", async () => {
    const ruleInput = {
      id: "rule-photo",
      rule_bn: "শিক্ষার্থীর ৩ কপি ছবি",
      rule_en: "3 passport photos",
      type: "document" as const,
      is_required: true,
      order_index: 3,
    };
    const dbRow = { ...ruleInput, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-12-29T00:00:00Z" };
    const okBuilder = createChainBuilder({ data: [dbRow], error: null });
    vi.mocked(supabase.from).mockReturnValue(okBuilder as never);

    const saved = await saveAdmissionRule(ruleInput);
    expect(supabase.from).toHaveBeenCalledWith("admission_rules");
    expect(okBuilder.update).toHaveBeenCalledTimes(1);
    expect(okBuilder.eq).toHaveBeenCalledWith("id", "rule-photo");
    const payload = okBuilder.update.mock.calls[0][0] as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(
      ["rule_bn", "rule_en", "type", "is_required", "order_index", "updated_at"].sort()
    );
    expect(saved.rule_bn).toBe("শিক্ষার্থীর ৩ কপি ছবি");

    // Now 0 rows -> must throw and not write cache
    localStorage.removeItem(RULES_CACHE_KEY);
    const emptyBuilder = createChainBuilder({ data: [], error: null });
    vi.mocked(supabase.from).mockReturnValue(emptyBuilder as never);
    await expect(saveAdmissionRule(ruleInput)).rejects.toThrow(/0 rows/);
    const cachedRules = JSON.parse(localStorage.getItem(RULES_CACHE_KEY) || "[]");
    expect(
      cachedRules.find((r: { id: string }) => r.id === "rule-photo")?.rule_bn
    ).toBe("শিক্ষার্থীর ২ কপি পাসপোর্ট সাইজ ছবি");
  });

  it("returns empty list from DB instead of stale defaults when table is genuinely empty", async () => {
    localStorage.setItem(FEES_CACHE_KEY, JSON.stringify(defaultFeeItems));
    const builder = createChainBuilder({ data: [], error: null });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    const items = await getFeeItems();
    expect(items).toEqual([]);
  });
});
