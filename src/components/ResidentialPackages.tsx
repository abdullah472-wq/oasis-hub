import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  BedDouble,
  Check,
  Coffee,
  Moon,
  PhoneCall,
  Printer,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
  Utensils,
} from "lucide-react";
import { useSiteSettings } from "@/lib/siteSettings";

type PackageId = "regular" | "premium" | "vip";
type MealKey = "morning" | "noon" | "night";

interface Meal {
  base: string;
  extras: string;
}

interface DayMenu {
  day: string;
  meals: Record<MealKey, Meal>;
}

interface PackageInfo {
  id: PackageId;
  name: string;
  price: string;
  breakdown: string;
  badge: string;
  icon: ReactNode;
  features: string[];
  isVip?: boolean;
}

const COLORS = {
  primary: "#08185A",
  accent: "#F15A24",
  dark: "#040D33",
  light: "#EEF2FF",
} as const;

const CONTACT_HREF = "tel:+8801820811511";
const PHONE_DISPLAY = "০১৮২০৮১১৫১১ / ০১৫৮১৮১৮৩৬৮";
const VIP_SNACKS =
  "ফজরের পরে ডিম সিদ্ধ · দুপুরে টিফিন: বিস্কুট/কেক · আসরের পরে রুটি ও কলা";
const MENU_FOOTER_NOTE =
  "খাবারের তালিকা ঋতু ও শিক্ষার্থীদের চাহিদা অনুযায়ী পরিবর্তন হতে পারে।";

const PACKAGES: PackageInfo[] = [
  {
    id: "regular",
    name: "রেগুলার",
    price: "৫,০০০৳",
    breakdown: "খাবার ৩,৫০০ + বেতন ১,০০০ + আবাসন ৫০০",
    badge: "আবাসিক প্যাকেজ",
    icon: <BedDouble className="h-5 w-5" />,
    features: [
      "তিন বেলা পুষ্টিকর খাবার",
      "সবাই একসাথে মেঝেতে বিছানা বিছিয়ে থাকবে",
      "প্রাথমিক চিকিৎসা ও বছরে দুবার স্বাস্থ্য পরীক্ষা",
    ],
  },
  {
    id: "premium",
    name: "প্রিমিয়াম",
    price: "৭,০০০৳",
    breakdown: "খাবার ৫,৫০০ + বেতন ১,০০০ + আবাসন ৫০০",
    badge: "অতিরিক্ত খাবার সুবিধা",
    icon: <Utensils className="h-5 w-5" />,
    features: [
      "সবাই একসাথে মেঝেতে বিছানা বিছিয়ে থাকবে",
      "মাসিক স্বাস্থ্য পরীক্ষা",
      "প্রতি বেলায় অতিরিক্ত তরকারির অপশন",
    ],
  },
  {
    id: "vip",
    name: "VIP",
    price: "১০,০০০৳",
    breakdown: "খাবার ৭,৫০০ + বেতন ১,০০০ + আবাসন ১,৫০০",
    badge: "সর্বোচ্চ সুবিধা",
    icon: <Sparkles className="h-5 w-5" />,
    features: [
      "ফজরের পরে ডিম সিদ্ধ, দুপুরে টিফিন (বিস্কুট/কেক), আসরের পরে রুটি ও কলা",
      "আলাদা রুমে নিজস্ব খাট ও আলমারি",
      "সাপ্তাহিক কাপড় ধোয়া ও ইস্ত্রি",
      "মাসিক স্বাস্থ্য পরীক্ষা",
      "ভর্তির সময় বিছানা-আসবাবের সেট",
    ],
    isVip: true,
  },
];

const WEEKLY_MENU: DayMenu[] = [
  {
    day: "শুক্রবার",
    meals: {
      morning: { base: "ভুনা খিচুরী", extras: "ডিম ফ্রাই / ডাল ভুনা / ভাজি" },
      noon: { base: "ভাত, গোশত, ডাল", extras: "ভুনা গোশত / ডিম ভুনা / ডাল ভুনা" },
      night: { base: "ভাত, সবজি, ডাল", extras: "ভাজি / ভর্তা / সবজি" },
    },
  },
  {
    day: "শনিবার",
    meals: {
      morning: {
        base: "ভাত, ভর্তা, ডাল / শাক",
        extras: "সবজি / ভাজি, ডিম সিদ্ধ",
      },
      noon: {
        base: "ভাত, ডিম, সবজি, ডাল",
        extras: "ডিম ভুনা / মাছ ভুনা / সবজি",
      },
      night: { base: "ভাত, সবজি, ডাল", extras: "ডিম ভুনা / সবজি / ভাজি" },
    },
  },
  {
    day: "রবিবার",
    meals: {
      morning: {
        base: "ভাত, ভর্তা, ডাল / শাক",
        extras: "সবজি / ভাজি, ডিম সিদ্ধ",
      },
      noon: {
        base: "ভাত, ডিম, সবজি, ডাল",
        extras: "ডিম ভুনা / মাছ ভুনা / সবজি",
      },
      night: {
        base: "ভাত, সবজি, ডাল / ডাল ঘাটা",
        extras: "ভাজি / ডিম ফ্রাই / ডাল ভুনা",
      },
    },
  },
  {
    day: "সোমবার",
    meals: {
      morning: { base: "ভাত, সবজি, ডাল", extras: "ডিম ফ্রাই / ডাল ভুনা / ভাজি" },
      noon: { base: "ভাত, মিক্স সবজি / ডাল", extras: "ডিম ভুনা" },
      night: {
        base: "ভাত, ভাজি, ডাল / সবজি",
        extras: "ডিম ভুনা / ভর্তা / সবজি",
      },
    },
  },
  {
    day: "মঙ্গলবার",
    meals: {
      morning: {
        base: "ভাত, ভর্তা, ডাল / সবজি",
        extras: "সবজি / ভাজি, ডিম সিদ্ধ",
      },
      noon: {
        base: "ভাত, মাছ, সবজি, ডাল / ভাজি, ডাল",
        extras: "গোশত ভুনা / মাছ ভুনা / ডাল ভুনা",
      },
      night: {
        base: "ভাত, ভাজি, দুধ, চিনি / কলা",
        extras: "ডিম ভুনা / ভাজি / সবজি",
      },
    },
  },
  {
    day: "বুধবার",
    meals: {
      morning: {
        base: "ভাত, সবজি, ডাল / ভাজি",
        extras: "শাক / ডাল ভুনা / ভর্তা",
      },
      noon: {
        base: "ভাত, মাছ, সবজি, ডাল / ভাজি, ডাল",
        extras: "ডিম ভুনা / মাছ ভুনা / সবজি",
      },
      night: { base: "ভাত, ভাজি / ডাল / ভর্তা", extras: "ডাল ভুনা / ভাজি" },
    },
  },
  {
    day: "বৃহস্পতিবার",
    meals: {
      morning: { base: "ভাত, ভর্তা, ডাল / ভাজি", extras: "সবজি / ভাজি" },
      noon: {
        base: "ভাত, মিক্স সবজি / ডাল",
        extras: "গোশত ভুনা / মাছ ভুনা / ডাল ভুনা",
      },
      night: {
        base: "ভাত, ভাজি, ডাল",
        extras: "ভাজি / ভর্তা / মিক্স সবজি",
      },
    },
  },
];

const MEAL_CARDS: Array<{
  key: MealKey;
  label: string;
  icon: ReactNode;
}> = [
  { key: "morning", label: "সকাল", icon: <Sunrise className="h-4 w-4" /> },
  { key: "noon", label: "দুপুর", icon: <Sun className="h-4 w-4" /> },
  { key: "night", label: "রাত", icon: <Moon className="h-4 w-4" /> },
];

const PRINT_BODY_CLASS = "printing-residential-packages";

interface PrintSheetProps {
  institutionName: string;
  address: string;
  logoUrl: string;
}

/** Clean A4-only sheet rendered through a body-level portal for one-click print/PDF. */
const PrintSheet = ({ institutionName, address, logoUrl }: PrintSheetProps) => (
  <div className="residential-print-sheet font-bengali">
    <div className="rp-header">
      <img src={logoUrl} alt={institutionName} className="rp-logo" />
      <div className="rp-header-text">
        <h1>{institutionName}</h1>
        <p>{address}</p>
        <p>ফোন: {PHONE_DISPLAY}</p>
      </div>
    </div>

    <h2 className="rp-title">আবাসিক প্যাকেজ</h2>
    <p className="rp-subtitle">
      তিনটি প্যাকেজে পাঠদান ও শিক্ষকের মনোযোগ সমান। তফাত শুধু খাবার ও থাকার
      সুবিধায়।
    </p>

    <div className="rp-cards">
      {PACKAGES.map((pkg) => (
        <div
          key={pkg.id}
          className={pkg.isVip ? "rp-card rp-card-vip" : "rp-card"}
        >
          <div className="rp-card-top">
            <strong className="rp-card-name">{pkg.name}</strong>
            <span className={pkg.isVip ? "rp-badge-accent" : "rp-badge-light"}>
              {pkg.badge}
            </span>
          </div>
          <p className="rp-price">
            {pkg.price} <span>/ মাস</span>
          </p>
          <p className="rp-breakdown">{pkg.breakdown}</p>
          <ul className="rp-features">
            {pkg.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          <p className="rp-cta">ভর্তির জন্য কল করুন: ০১৮২০৮১১৫১১</p>
        </div>
      ))}
    </div>

    <div className="rp-notes">
      <p>রাতে ২-৩ জন ওস্তাদ ছাত্রদের সাথে একই ফ্লোরে অবস্থান করেন।</p>
      <p>ভর্তি ও প্যাকেজ সম্পর্কে জানতে ফোন করুন: {PHONE_DISPLAY}</p>
    </div>

    <h3 className="rp-menu-title">সাপ্তাহিক খাবারের তালিকা</h3>
    <p className="rp-menu-hint">
      রেগুলার: শুধু প্রধান খাবার · প্রিমিয়াম ও VIP: প্রধান খাবার + অতিরিক্ত অপশন
    </p>
    <table className="rp-table">
      <thead>
        <tr>
          <th className="rp-day-col">দিন</th>
          <th>সকাল</th>
          <th>দুপুর</th>
          <th>রাত</th>
        </tr>
      </thead>
      <tbody>
        {WEEKLY_MENU.map((entry) => (
          <tr key={entry.day}>
            <td className="rp-day-cell">{entry.day}</td>
            {MEAL_CARDS.map(({ key }) => (
              <td key={key}>
                <span>{entry.meals[key].base}</span>
                <span className="rp-extras">
                  অতিরিক্ত: {entry.meals[key].extras}
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>

    <div className="rp-vip-snacks">
      <strong>VIP বিশেষ:</strong> {VIP_SNACKS}
    </div>
    <p className="rp-footer-note">{MENU_FOOTER_NOTE}</p>
  </div>
);

const ResidentialPackages = () => {
  const { settings } = useSiteSettings();
  const [selectedPackage, setSelectedPackage] = useState<PackageId>("regular");
  const [selectedDay, setSelectedDay] = useState<string>(WEEKLY_MENU[0].day);
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    return () => {
      document.body.classList.remove(PRINT_BODY_CLASS);
    };
  }, []);

  const handlePrint = () => {
    document.body.classList.add(PRINT_BODY_CLASS);
    let fallbackTimer: number | undefined;
    const cleanup = () => {
      document.body.classList.remove(PRINT_BODY_CLASS);
      window.removeEventListener("afterprint", cleanup);
      if (fallbackTimer !== undefined) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = undefined;
      }
    };
    window.addEventListener("afterprint", cleanup);
    try {
      window.print();
      // Fallback for browsers that do not fire afterprint reliably.
      fallbackTimer = window.setTimeout(cleanup, 60_000);
    } catch (error) {
      cleanup();
      throw error;
    }
  };

  const activeDay =
    WEEKLY_MENU.find((entry) => entry.day === selectedDay) ?? WEEKLY_MENU[0];
  const activePackage =
    PACKAGES.find((pkg) => pkg.id === selectedPackage) ?? PACKAGES[0];

  return (
    <section
      id="residential-packages"
      className="scroll-mt-36 font-bengali"
      aria-labelledby="residential-packages-title"
    >
      {/* ================= SECTION HEADER ================= */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span
            className="mb-3 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold"
            style={{ backgroundColor: COLORS.light, color: COLORS.primary }}
          >
            <BedDouble className="h-3.5 w-3.5" />
            আবাসিক সুবিধা ও খাবার
          </span>
          <h2
            id="residential-packages-title"
            className="text-2xl font-extrabold tracking-tight sm:text-3xl"
            style={{ color: COLORS.primary }}
          >
            আবাসিক প্যাকেজ
          </h2>
          <p className="mt-2 max-w-3xl text-sm sm:text-base text-[#334155]">
            তিনটি প্যাকেজে পাঠদান ও শিক্ষকের মনোযোগ সমান। তফাত শুধু খাবার ও
            থাকার সুবিধায়।
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="print:hidden inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#040D33] active:bg-[#040D33] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F15A24]"
          style={{ backgroundColor: COLORS.primary }}
        >
          <Printer className="h-4 w-4" />
          প্রিন্ট / পিডিএফ
        </button>
      </div>

      {/* ================= THREE PACKAGE CARDS ================= */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {PACKAGES.map((pkg) => {
          const isSelected = selectedPackage === pkg.id;
          return (
            <article
              key={pkg.id}
              data-package={pkg.id}
              onClick={() => setSelectedPackage(pkg.id)}
              className={`relative flex cursor-pointer flex-col overflow-hidden rounded-[1.5rem] border-2 transition-all duration-200 ${
                isSelected
                  ? "ring-2 ring-[#F15A24] ring-offset-2 ring-offset-white"
                  : "hover:-translate-y-1 hover:shadow-lg"
              }`}
              style={
                pkg.isVip
                  ? {
                      background: `linear-gradient(145deg, ${COLORS.primary}, ${COLORS.dark})`,
                      borderColor: COLORS.dark,
                      color: "#FFFFFF",
                    }
                  : {
                      backgroundColor: "#FFFFFF",
                      borderColor: COLORS.primary,
                      color: COLORS.dark,
                    }
              }
            >
              <div className="flex items-center justify-between gap-2 px-6 pt-6">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl"
                  style={
                    pkg.isVip
                      ? { backgroundColor: "rgba(255,255,255,0.12)", color: "#FFFFFF" }
                      : { backgroundColor: COLORS.light, color: COLORS.primary }
                  }
                >
                  {pkg.icon}
                </span>
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-bold"
                  style={
                    pkg.isVip
                      ? { backgroundColor: COLORS.accent, color: "#FFFFFF" }
                      : { backgroundColor: COLORS.light, color: COLORS.primary }
                  }
                >
                  {pkg.badge}
                </span>
              </div>

              <div className="px-6 pt-4">
                <h3
                  className="text-xl font-extrabold"
                  style={pkg.isVip ? { color: "#FFFFFF" } : { color: COLORS.primary }}
                >
                  {pkg.name}
                </h3>
                <p className="mt-2 flex flex-wrap items-baseline gap-1.5">
                  <span
                    className="text-3xl font-black tracking-tight"
                    style={pkg.isVip ? { color: "#FFFFFF" } : { color: COLORS.primary }}
                  >
                    {pkg.price}
                  </span>
                  <span
                    className="text-sm font-semibold"
                    style={pkg.isVip ? { color: "rgba(255,255,255,0.75)" } : { color: "#475569" }}
                  >
                    / মাস
                  </span>
                </p>
                <p
                  className="mt-3 rounded-lg px-3 py-2 text-xs font-semibold"
                  style={
                    pkg.isVip
                      ? { backgroundColor: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.9)" }
                      : { backgroundColor: COLORS.light, color: COLORS.primary }
                  }
                >
                  {pkg.breakdown}
                </p>
              </div>

              <ul className="flex-1 space-y-3 px-6 py-5 text-sm leading-relaxed">
                {pkg.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <span
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                      style={
                        pkg.isVip
                          ? { backgroundColor: COLORS.accent, color: "#FFFFFF" }
                          : { backgroundColor: COLORS.light, color: COLORS.primary }
                      }
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                    <span style={pkg.isVip ? { color: "rgba(255,255,255,0.92)" } : { color: "#1E293B" }}>
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="px-6 pb-6 pt-1">
                <a
                  href={CONTACT_HREF}
                  onClick={(event) => event.stopPropagation()}
                  className="print:hidden flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  style={
                    pkg.isVip
                      ? { backgroundColor: COLORS.accent, color: "#FFFFFF" }
                      : { backgroundColor: COLORS.primary, color: "#FFFFFF" }
                  }
                >
                  <PhoneCall className="h-4 w-4" />
                  ভর্তির জন্য কল করুন
                </a>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedPackage(pkg.id);
                  }}
                  className="print:hidden mt-3 w-full text-center text-xs font-semibold underline-offset-4 hover:underline"
                  style={
                    pkg.isVip
                      ? { color: "rgba(255,255,255,0.8)" }
                      : { color: COLORS.primary }
                  }
                >
                  {isSelected
                    ? "✓ এই প্যাকেজের মেনু নিচে দেখানো হচ্ছে"
                    : "এই প্যাকেজের মেনু দেখুন"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* ================= SUPERVISION & CONTACT NOTES ================= */}
      <div
        className="mt-6 space-y-2 rounded-2xl border px-5 py-4 text-sm"
        style={{
          backgroundColor: COLORS.light,
          borderColor: "rgba(8,24,90,0.15)",
          color: COLORS.primary,
        }}
      >
        <p className="flex items-start gap-2.5 font-medium">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>রাতে ২-৩ জন ওস্তাদ ছাত্রদের সাথে একই ফ্লোরে অবস্থান করেন।</span>
        </p>
        <p className="flex items-start gap-2.5 font-semibold">
          <PhoneCall className="mt-0.5 h-4 w-4 shrink-0" />
          <span>ভর্তি ও প্যাকেজ সম্পর্কে জানতে ফোন করুন: {PHONE_DISPLAY}</span>
        </p>
      </div>

      {/* ================= INTERACTIVE 7-DAY MEAL MENU ================= */}
      <div className="mt-14 overflow-hidden rounded-[1.5rem] border-2 bg-white shadow-sm" style={{ borderColor: "rgba(8,24,90,0.18)" }}>
        <div
          className="flex items-center gap-3 px-6 py-5 text-white"
          style={{ backgroundColor: COLORS.primary }}
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: "rgba(255,255,255,0.14)" }}
          >
            <Utensils className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-extrabold sm:text-xl">সাপ্তাহিক খাবারের তালিকা</h3>
            <p className="text-xs opacity-85 sm:text-sm">
              প্যাকেজ ও দিন নির্বাচন করে তিন বেলার খাবার দেখুন
            </p>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-7">
          {/* Package Tabs */}
          <div
            role="tablist"
            aria-label="প্যাকেজ অনুযায়ী মেনু"
            className="print:hidden flex flex-wrap gap-1.5 rounded-2xl p-1.5"
            style={{ backgroundColor: COLORS.light }}
          >
            {PACKAGES.map((pkg) => {
              const active = selectedPackage === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedPackage(pkg.id)}
                  className="flex-1 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F15A24]"
                  style={
                    active
                      ? pkg.isVip
                        ? { backgroundColor: COLORS.accent, color: "#FFFFFF" }
                        : { backgroundColor: COLORS.primary, color: "#FFFFFF" }
                      : { backgroundColor: "transparent", color: COLORS.primary }
                  }
                >
                  {pkg.name}
                </button>
              );
            })}
          </div>

          {/* Day Tabs */}
          <div
            role="tablist"
            aria-label="সপ্তাহের দিন নির্বাচন"
            className="print:hidden no-scrollbar flex gap-2 overflow-x-auto pb-1"
          >
            {WEEKLY_MENU.map((entry) => {
              const active = selectedDay === entry.day;
              return (
                <button
                  key={entry.day}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedDay(entry.day)}
                  className="shrink-0 rounded-xl border px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F15A24]"
                  style={
                    active
                      ? { backgroundColor: COLORS.accent, borderColor: COLORS.accent, color: "#FFFFFF" }
                      : {
                          backgroundColor: "#FFFFFF",
                          borderColor: "rgba(8,24,90,0.2)",
                          color: COLORS.primary,
                        }
                  }
                >
                  {entry.day}
                </button>
              );
            })}
          </div>

          {/* Selected Context */}
          <p className="text-xs font-semibold sm:text-sm" style={{ color: COLORS.primary }}>
            {activeDay.day} — {activePackage.name} প্যাকেজের খাবার
          </p>

          {/* Three Meal Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {MEAL_CARDS.map(({ key, label, icon }) => {
              const meal = activeDay.meals[key];
              const showExtras = selectedPackage !== "regular" && meal.extras.length > 0;
              return (
                <div
                  key={key}
                  className="rounded-2xl border p-5"
                  style={{
                    backgroundColor: COLORS.light,
                    borderColor: "rgba(8,24,90,0.14)",
                  }}
                >
                  <div className="mb-3 flex items-center gap-2">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: COLORS.primary }}
                    >
                      {icon}
                    </span>
                    <h4 className="text-base font-extrabold" style={{ color: COLORS.primary }}>
                      {label}
                    </h4>
                  </div>
                  <p className="text-sm font-bold leading-relaxed sm:text-base" style={{ color: COLORS.dark }}>
                    {meal.base}
                  </p>
                  {showExtras ? (
                    <div className="mt-3 rounded-xl border bg-white p-3" style={{ borderColor: "rgba(241,90,36,0.3)" }}>
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-bold" style={{ color: COLORS.accent }}>
                        <Coffee className="h-3.5 w-3.5" />
                        অতিরিক্ত অপশন
                      </p>
                      <p className="text-sm font-medium leading-relaxed" style={{ color: COLORS.primary }}>
                        {meal.extras}
                      </p>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* VIP-only Snack Box */}
          {selectedPackage === "vip" ? (
            <div
              className="rounded-2xl border-2 px-5 py-4"
              style={{
                backgroundColor: "#FFF4ED",
                borderColor: COLORS.accent,
                color: COLORS.dark,
              }}
            >
              <span
                className="mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-bold text-white"
                style={{ backgroundColor: COLORS.accent }}
              >
                <Sparkles className="h-3 w-3" />
                VIP বিশেষ খাবার
              </span>
              <p className="text-sm font-bold leading-relaxed">{VIP_SNACKS}</p>
            </div>
          ) : null}

          <p className="pt-1 text-center text-xs font-medium sm:text-sm" style={{ color: "#475569" }}>
            {MENU_FOOTER_NOTE}
          </p>
        </div>
      </div>

      {/* Print-only A4 sheet (hidden on screen, shown only when print button is used) */}
      {portalReady
        ? createPortal(
            <div id="residential-print-root" aria-hidden="true">
              <PrintSheet
                institutionName={settings.institution_name_bn || "আননূর তাহফিজুল কুরআন মাদরাসা"}
                address={
                  settings.address_boys_campus_bn ||
                  "আননূর তাহফিজুল কুরআন মাদরাসা, কাপাসিয়া বাজার রোড, কাপাসিয়া, গাজীপুর"
                }
                logoUrl={settings.logo_url || "/site-logo.png"}
              />
            </div>,
            document.body
          )
        : null}
    </section>
  );
};

export default ResidentialPackages;
