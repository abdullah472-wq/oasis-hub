import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { supabase } from "@/lib/supabase/client";
import {
  getApprovedReviews,
  getAllReviews,
  applyNonTourReviewFilters,
  isTourStorageRow,
  isTourRelatedReview,
} from "@/lib/reviews";
import { TestimonialModeration } from "@/components/admin/content/TestimonialModeration";

vi.mock("@/lib/supabase/client", () => ({
  supabase: {
    from: vi.fn(),
  },
  logAdminActivity: vi.fn().mockResolvedValue(undefined),
  ensureSupabaseAdminAuth: vi.fn().mockResolvedValue(true),
}));

interface QueryResult {
  data: unknown;
  error: unknown;
  count?: number;
}

const createBuilder = (result: QueryResult) => {
  const calls: Array<{ method: string; args: unknown[] }> = [];
  const builder: Record<string, unknown> = {};
  const methods = [
    "select",
    "eq",
    "neq",
    "not",
    "like",
    "order",
    "limit",
    "update",
    "insert",
    "delete",
    "upsert",
  ];
  for (const m of methods) {
    builder[m] = vi.fn((...args: unknown[]) => {
      calls.push({ method: m, args });
      return builder;
    });
  }
  builder.then = (
    resolve: (v: QueryResult) => unknown,
    reject?: (e: unknown) => unknown
  ) => Promise.resolve(result).then(resolve, reject);

  return Object.assign(builder, {
    calls,
    neq: builder.neq as ReturnType<typeof vi.fn>,
    not: builder.not as ReturnType<typeof vi.fn>,
    eq: builder.eq as ReturnType<typeof vi.fn>,
    delete: builder.delete as ReturnType<typeof vi.fn>,
    update: builder.update as ReturnType<typeof vi.fn>,
    insert: builder.insert as ReturnType<typeof vi.fn>,
  });
};

const realApprovedRow = {
  id: "rev-1",
  author_name: "মোঃ রহিম উদ্দিন",
  relation_title_bn: "অভিভাবক",
  relation_title_en: "google||Guardian",
  review_text_bn: "চমৎকার মাদরাসা",
  review_text_en: null,
  rating: 5,
  is_approved: true,
  created_at: "2026-12-20T00:00:00Z",
};

const realPendingRow = {
  id: "rev-2",
  author_name: "কামরুল হাসান",
  relation_title_bn: "অভিভাবক",
  relation_title_en: "website||Guardian",
  review_text_bn: "শিক্ষকদের আচরণ খুব ভালো",
  review_text_en: null,
  rating: 4,
  is_approved: false,
  created_at: "2026-12-21T00:00:00Z",
};

const tourRegRow = {
  id: "db-tour-reg-1",
  author_name: "tour-reg-1735000000000",
  relation_title_bn: "__TOUR_REG_V1__",
  relation_title_en: null,
  review_text_bn: '{"id":"tour-reg-1735000000000","ticketNumber":"T-101"}',
  rating: 5,
  is_approved: true,
  created_at: "2026-12-22T00:00:00Z",
};

const tourBusRow = {
  id: "db-bus-1",
  author_name: "bus-1",
  relation_title_bn: "__TOUR_BUS_V1__",
  relation_title_en: null,
  review_text_bn: '{"id":"bus-1","name":"বাস ১"}',
  rating: 5,
  is_approved: true,
  created_at: "2026-12-23T00:00:00Z",
};

const tourBusDelRow = {
  id: "db-bus-del-1",
  author_name: "bus-2",
  relation_title_bn: "__TOUR_BUS_DEL_V1__",
  relation_title_en: null,
  review_text_bn: '{"id":"bus-2"}',
  rating: 5,
  is_approved: true,
  created_at: "2026-12-23T01:00:00Z",
};

const tourSettingsRow = {
  id: "db-tour-settings-1",
  author_name: "tour_settings",
  relation_title_bn: "__TOUR_SETTINGS_V1__",
  relation_title_en: null,
  review_text_bn: '{"price":1500}',
  rating: 5,
  is_approved: true,
  created_at: "2026-12-24T00:00:00Z",
};

// Edge case: author_name has tour-reg- prefix even if title does not contain the tag
const tourAuthorOnlyRow = {
  id: "db-tour-edge",
  author_name: "tour-reg-99999999",
  relation_title_bn: "অভিভাবক",
  relation_title_en: "Guardian",
  review_text_bn: '{"ticketNumber":"T-999"}',
  rating: 5,
  is_approved: true,
  created_at: "2026-12-25T00:00:00Z",
};

const allMixedRows = [
  tourSettingsRow,
  tourAuthorOnlyRow,
  tourBusRow,
  tourRegRow,
  tourBusDelRow,
  realPendingRow,
  realApprovedRow,
];

const REVIEWS_CACHE_KEY = "oasis_testimonials_cache";

describe("Review filtering of tour module records in testimonials", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("isTourStorageRow / isTourRelatedReview detect tour tags and tour-reg- authors accurately", () => {
    expect(isTourStorageRow(tourRegRow)).toBe(true);
    expect(isTourStorageRow(tourBusRow)).toBe(true);
    expect(isTourStorageRow(tourBusDelRow)).toBe(true);
    expect(isTourStorageRow(tourSettingsRow)).toBe(true);
    expect(isTourStorageRow(tourAuthorOnlyRow)).toBe(true);

    expect(isTourStorageRow(realApprovedRow)).toBe(false);
    expect(isTourStorageRow(realPendingRow)).toBe(false);
    expect(isTourStorageRow({ author_name: "TOUR", relation_title_bn: "পর্যটক অভিভাবক" })).toBe(false);

    expect(
      isTourRelatedReview({ name: "tour-reg-123", relation: "__TOUR_REG_V1__" })
    ).toBe(true);
    expect(isTourRelatedReview({ name: "রহিম", relation: "অভিভাবক" })).toBe(false);
  });

  it("applyNonTourReviewFilters chains neq for tour tags and not ilike for tour-reg- authors", () => {
    const builder = createBuilder({ data: [], error: null });
    applyNonTourReviewFilters(builder as never);

    expect(builder.neq).toHaveBeenCalledWith("relation_title_bn", "__TOUR_REG_V1__");
    expect(builder.neq).toHaveBeenCalledWith("relation_title_bn", "__TOUR_BUS_V1__");
    expect(builder.neq).toHaveBeenCalledWith("relation_title_bn", "__TOUR_BUS_DEL_V1__");
    expect(builder.neq).toHaveBeenCalledWith("relation_title_bn", "__TOUR_SETTINGS_V1__");
    expect(builder.not).toHaveBeenCalledWith("author_name", "ilike", "tour-reg-%");
    expect(builder.delete).not.toHaveBeenCalled();
    expect(builder.update).not.toHaveBeenCalled();
  });

  it("getApprovedReviews (public homepage) filters at query level and never returns tour records", async () => {
    // Server applies is_approved = true; even if it still returned tour rows, JS filter is a second safety net
    const approvedServerRows = allMixedRows.filter((r) => r.is_approved);
    const builder = createBuilder({ data: approvedServerRows, error: null });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    const reviews = await getApprovedReviews();

    expect(supabase.from).toHaveBeenCalledWith("testimonials");
    expect(builder.neq).toHaveBeenCalledWith("relation_title_bn", "__TOUR_REG_V1__");
    expect(builder.not).toHaveBeenCalledWith("author_name", "ilike", "tour-reg-%");
    expect(builder.eq).toHaveBeenCalledWith("is_approved", true);

    expect(reviews.map((r) => r.id)).toEqual(["rev-1"]);
    expect(reviews.every((r) => !isTourRelatedReview(r))).toBe(true);
    expect(builder.delete).not.toHaveBeenCalled();
    expect(builder.update).not.toHaveBeenCalled();
  });

  it("getAllReviews (admin dashboard) excludes tour records and counts only genuine pending reviews", async () => {
    const builder = createBuilder({ data: allMixedRows, error: null });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    const reviews = await getAllReviews();

    expect(builder.neq).toHaveBeenCalledWith("relation_title_bn", "__TOUR_REG_V1__");
    expect(builder.not).toHaveBeenCalledWith("author_name", "ilike", "tour-reg-%");
    expect(reviews.map((r) => r.id).sort()).toEqual(["rev-1", "rev-2"]);
    expect(reviews.filter((r) => !r.approved)).toHaveLength(1);
    expect(builder.delete).not.toHaveBeenCalled();
  });

  it("ignores stale tour items previously written into localStorage review cache", async () => {
    localStorage.setItem(
      REVIEWS_CACHE_KEY,
      JSON.stringify([
        {
          id: "cached-tour-reg",
          name: "tour-reg-777",
          relation: "__TOUR_REG_V1__",
          review: '{"ticketNumber":"X"}',
          rating: 5,
          approved: true,
          createdAt: Date.now(),
        },
        {
          id: "cached-real-review",
          name: "সালমা বেগম",
          relation: "অভিভাবক",
          review: "সন্তানের পড়াশোনা নিয়ে সন্তুষ্ট",
          rating: 5,
          approved: true,
          createdAt: Date.now(),
        },
      ])
    );

    const builder = createBuilder({ data: [realApprovedRow], error: null });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    const approved = await getApprovedReviews();
    expect(approved.map((r) => r.id).sort()).toEqual(["cached-real-review", "rev-1"]);
    expect(approved.some((r) => r.id === "cached-tour-reg")).toBe(false);
  });

  it("TestimonialModeration admin list renders only real reviews, never tour registrations/buses", async () => {
    const builder = createBuilder({ data: allMixedRows, error: null });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    render(<TestimonialModeration />);

    // Both real reviews (approved & pending) appear
    await screen.findByText('"চমৎকার মাদরাসা"');
    expect(screen.getByText('"শিক্ষকদের আচরণ খুব ভালো"')).toBeInTheDocument();

    // No tour tags, tour-reg- names, or JSON ticket content rendered anywhere
    expect(screen.queryByText(/__TOUR_/)).toBeNull();
    expect(screen.queryByText(/tour-reg-/)).toBeNull();
    expect(screen.queryByText(/tour_settings/)).toBeNull();
    expect(screen.queryByText(/ticketNumber/)).toBeNull();
    expect(screen.queryByText(/বাস ১/)).toBeNull();

    // Query went through Supabase filters, and no tour row was deleted or updated
    expect(builder.neq).toHaveBeenCalledWith("relation_title_bn", "__TOUR_REG_V1__");
    expect(builder.not).toHaveBeenCalledWith("author_name", "ilike", "tour-reg-%");
    expect(builder.delete).not.toHaveBeenCalled();
    expect(builder.update).not.toHaveBeenCalled();
  });

  it("TestimonialModeration shows empty state (or defaults) cleanly when only tour rows exist", async () => {
    const tourOnlyRows = [tourRegRow, tourBusRow, tourSettingsRow];
    const builder = createBuilder({ data: tourOnlyRows, error: null });
    vi.mocked(supabase.from).mockReturnValue(builder as never);

    render(<TestimonialModeration />);

    // Tour rows must never appear even while real review fallback runs
    expect(screen.queryByText(/tour-reg-/)).toBeNull();
    expect(screen.queryByText(/__TOUR_/)).toBeNull();

    // Default sample reviews fallback renders only non-tour items
    const rahim = await screen.findAllByText("মোঃ রহিম উদ্দিন");
    expect(rahim.length).toBeGreaterThan(0);
    expect(screen.queryByText(/__TOUR_/)).toBeNull();
    expect(screen.queryByText(/tour-reg-/)).toBeNull();
    expect(builder.delete).not.toHaveBeenCalled();
  });
});
