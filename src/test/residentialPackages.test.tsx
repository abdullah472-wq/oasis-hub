import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, within, cleanup } from "@testing-library/react";
import ResidentialPackages from "@/components/ResidentialPackages";
import { defaultSiteSettings } from "@/lib/siteSettings";

vi.mock("@/lib/siteSettings", () => ({
  defaultSiteSettings: {
    institution_name_bn: "আননূর তাহফিজুল কুরআন মাদরাসা",
    address_boys_campus_bn: "কাপাসিয়া বাজার রোড, কাপাসিয়া, গাজীপুর",
    logo_url: "/site-logo.png",
  },
  useSiteSettings: () => ({ settings: defaultSiteSettings, loading: false }),
}));

describe("ResidentialPackages", () => {
  beforeEach(() => {
    vi.spyOn(window, "print").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    document.body.classList.remove("printing-residential-packages");
    vi.restoreAllMocks();
  });

  it("renders exact section title, subtitle and three package cards", () => {
    const { container } = render(<ResidentialPackages />);
    const ui = within(container);

    expect(ui.getByRole("heading", { name: "আবাসিক প্যাকেজ" })).toBeInTheDocument();
    expect(
      ui.getByText(
        /তিনটি প্যাকেজে পাঠদান ও শিক্ষকের মনোযোগ সমান। তফাত শুধু খাবার ও থাকার সুবিধায়।/
      )
    ).toBeInTheDocument();
    expect(
      ui.queryByText(/নতুন ফি ফেব্রুয়ারি ২০২৭ থেকে কার্যকর/)
    ).not.toBeInTheDocument();

    for (const name of ["রেগুলার", "প্রিমিয়াম", "VIP"]) {
      expect(ui.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(ui.getByText("৫,০০০৳")).toBeInTheDocument();
    expect(ui.getByText("৭,০০০৳")).toBeInTheDocument();
    expect(ui.getByText("১০,০০০৳")).toBeInTheDocument();
    expect(ui.getByText("সর্বোচ্চ সুবিধা")).toBeInTheDocument();
    expect(ui.getByText("খাবার ৩,০০০ + বেতন ১,৫০০ + আবাসন ৫০০")).toBeInTheDocument();
    expect(ui.getByText("খাবার ৫,০০০ + বেতন ১,৫০০ + আবাসন ৫০০")).toBeInTheDocument();
    expect(ui.getByText("খাবার ৭,০০০ + বেতন ১,৫০০ + আবাসন ১,৫০০")).toBeInTheDocument();
    expect(ui.getByText("তিন বেলা পুষ্টিকর খাবার")).toBeInTheDocument();
    expect(ui.getByText("প্রাথমিক চিকিৎসা ও বছরে দুবার স্বাস্থ্য পরীক্ষা")).toBeInTheDocument();
    expect(ui.getByText("প্রতি বেলায় অতিরিক্ত তরকারির অপশন")).toBeInTheDocument();
    expect(ui.getByText("আলাদা রুমে নিজস্ব খাট ও আলমারি")).toBeInTheDocument();
    expect(ui.getByText("সাপ্তাহিক কাপড় ধোয়া ও ইস্ত্রি")).toBeInTheDocument();
    expect(ui.getByText("ভর্তির সময় বিছানা-আসবাবের সেট")).toBeInTheDocument();

    const callLinks = ui.getAllByRole("link", { name: /ভর্তির জন্য কল করুন/ });
    expect(callLinks).toHaveLength(3);
    for (const link of callLinks) {
      expect(link).toHaveAttribute("href", "tel:+8801820811511");
    }

    expect(
      ui.getByText(/রাতে ২-৩ জন ওস্তাদ ছাত্রদের সাথে একই ফ্লোরে অবস্থান করেন।/)
    ).toBeInTheDocument();
    expect(
      ui.getByText(/ভর্তি ও প্যাকেজ সম্পর্কে জানতে ফোন করুন: ০১৮২০৮১১৫১১ \/ ০১৫৮১৮১৮৩৬৮/)
    ).toBeInTheDocument();
  });

  it("syncs package card clicks with the menu and shows base + extras correctly", () => {
    const { container } = render(<ResidentialPackages />);
    const ui = within(container);

    const packageTabs = ui.getByRole("tablist", { name: "প্যাকেজ অনুযায়ী মেনু" });
    expect(within(packageTabs).getByRole("tab", { name: "রেগুলার" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(ui.getByText("ভুনা খিচুরী")).toBeInTheDocument();
    expect(ui.queryByText("ডিম ফ্রাই / ডাল ভুনা / ভাজি")).not.toBeInTheDocument();
    expect(ui.queryByText("অতিরিক্ত অপশন")).not.toBeInTheDocument();

    fireEvent.click(container.querySelector('[data-package="premium"]')!);
    expect(within(packageTabs).getByRole("tab", { name: "প্রিমিয়াম" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(ui.getAllByText("ডিম ফ্রাই / ডাল ভুনা / ভাজি")).toHaveLength(1);
    expect(ui.getAllByText("অতিরিক্ত অপশন")).toHaveLength(3);
    expect(ui.queryByText(/প্রতি বেলায় ২টি তরকারি:/)).not.toBeInTheDocument();
    expect(
      ui.queryByText(/ফজরের পরে ডিম সিদ্ধ · দুপুরে টিফিন: বিস্কুট\/কেক · আসরের পরে রুটি ও কলা/)
    ).not.toBeInTheDocument();

    fireEvent.click(container.querySelector('[data-package="vip"]')!);
    expect(within(packageTabs).getByRole("tab", { name: "VIP" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(
      ui.getByText(/ফজরের পরে ডিম সিদ্ধ · দুপুরে টিফিন: বিস্কুট\/কেক · আসরের পরে রুটি ও কলা/)
    ).toBeInTheDocument();
  });

  it("switches between all seven days and updates the three meals", () => {
    const { container } = render(<ResidentialPackages />);
    const ui = within(container);

    const dayTabs = ui.getByRole("tablist", { name: "সপ্তাহের দিন নির্বাচন" });
    const days = [
      "শুক্রবার",
      "শনিবার",
      "রবিবার",
      "সোমবার",
      "মঙ্গলবার",
      "বুধবার",
      "বৃহস্পতিবার",
    ];
    for (const day of days) {
      expect(within(dayTabs).getByRole("tab", { name: day })).toBeInTheDocument();
    }

    fireEvent.click(within(dayTabs).getByRole("tab", { name: "মঙ্গলবার" }));
    expect(ui.getByText("ভাত, ভাজি, দুধ, চিনি / কলা")).toBeInTheDocument();
    expect(ui.getByText(/মঙ্গলবার — রেগুলার প্যাকেজের খাবার/)).toBeInTheDocument();
    for (const meal of ["সকাল", "দুপুর", "রাত"]) {
      expect(ui.getByRole("heading", { name: meal })).toBeInTheDocument();
    }
    expect(
      ui.getByText("খাবারের তালিকা ঋতু ও শিক্ষার্থীদের চাহিদা অনুযায়ী পরিবর্তন হতে পারে।")
    ).toBeInTheDocument();
  });

  it("prints via window.print and renders a clean A4 print sheet", () => {
    render(<ResidentialPackages />);

    fireEvent.click(screen.getByRole("button", { name: /প্রিন্ট \/ পিডিএফ/ }));
    expect(window.print).toHaveBeenCalledTimes(1);
    expect(document.body.classList.contains("printing-residential-packages")).toBe(true);

    fireEvent(window, new Event("afterprint"));
    expect(document.body.classList.contains("printing-residential-packages")).toBe(false);

    const printRoot = document.getElementById("residential-print-root");
    expect(printRoot).not.toBeNull();
    const sheet = within(printRoot!);
    expect(sheet.getByText("আননূর তাহফিজুল কুরআন মাদরাসা")).toBeInTheDocument();
    expect(sheet.getByText(/ফোন: ০১৮২০৮১১৫১১ \/ ০১৫৮১৮১৮৩৬৮/)).toBeInTheDocument();
    expect(sheet.getByText("সর্বোচ্চ সুবিধা")).toBeInTheDocument();
    expect(sheet.getAllByRole("row", { hidden: true })).toHaveLength(8); // header + 7 days
    expect(
      sheet.getByText(/ফজরের পরে ডিম সিদ্ধ · দুপুরে টিফিন: বিস্কুট\/কেক · আসরের পরে রুটি ও কলা/)
    ).toBeInTheDocument();
  });
});
