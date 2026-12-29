import React from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  MapPin,
  Bus,
  Utensils,
  Shirt,
  Sparkles,
  CheckCircle2,
  Users,
  Compass,
  Heart,
  Images,
  Camera,
  Film,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { getTourSettings } from "@/lib/tourService";

export default function TourLanding() {
  const settings = getTourSettings();

  return (
    <div className="min-h-screen bg-slate-50 font-bengali text-slate-900">
      {/* ================= 1. COMPLETED / RECAP HERO & BANNER ================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-950 text-white pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-500/20 via-transparent to-transparent pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs sm:text-sm font-semibold backdrop-blur-md">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>আননূর তাহফিজুল কুরআন মাদ্রাসা • স্মৃতিময় শিক্ষা সফর</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              বার্ষিক শিক্ষা সফর – ২০২৬
              <span className="block text-2xl sm:text-3xl lg:text-4xl text-amber-300 font-bold mt-3">
                ট্যুর সম্পন্ন / মেমোরিজ
              </span>
            </h1>

            {/* Completion Banner */}
            <div className="rounded-3xl bg-white/10 backdrop-blur-xl border border-emerald-400/30 shadow-2xl p-6 sm:p-10 space-y-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-full bg-emerald-500/25 border border-emerald-400/40 flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9 sm:w-11 sm:h-11 text-emerald-300" />
              </div>

              <h2 className="text-xl sm:text-3xl font-extrabold text-emerald-200 leading-relaxed">
                আলহামদুলিল্লাহ! বার্ষিক শিক্ষা সফর – ২০২৬ সফলভাবে সম্পন্ন হয়েছে।
              </h2>

              <p className="text-sm sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
                সফরে অংশগ্রহণকারী সকল শিক্ষার্থী, অভিভাবক, শিক্ষক ও সংশ্লিষ্ট সকলকে আননূর তাহফিজুল কুরআন মাদ্রাসার পক্ষ থেকে আন্তরিক ধন্যবাদ।
              </p>
            </div>

            {/* Tour Info Highlights (Recap) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-3xl mx-auto text-left">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold mb-1.5">
                  <MapPin className="w-4 h-4" />
                  <span>গন্তব্য</span>
                </div>
                <div className="font-bold text-sm sm:text-base text-white">
                  {settings.destination || "নন্দন পার্ক, সাভার"}
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4">
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold mb-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>ভ্রমণের তারিখ</span>
                </div>
                <div className="font-bold text-sm sm:text-base text-white">{settings.tourDate}</div>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4">
                <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold mb-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>সফরের অবস্থা</span>
                </div>
                <div className="font-bold text-sm sm:text-base text-emerald-300">আলহামদুলিল্লাহ, সফলতম</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. GALLERY & VIDEO CTA ================= */}
      <section className="container mx-auto px-4 -mt-8 relative z-20">
        <div className="max-w-4xl mx-auto rounded-3xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 p-1 shadow-2xl">
          <div className="bg-white rounded-[22px] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
              <div className="w-14 h-14 shrink-0 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Camera className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <Film className="w-3.5 h-3.5" />
                  <span>স্মৃতির অ্যালবাম ও ভিডিও</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  সফরের স্মৃতিময় মুহূর্তগুলো এক নজরে
                </h3>
                <p className="text-slate-600 text-sm">
                  নন্দন পার্কের আনন্দঘন সফরের ছবি ও ভিডিও এখন আমাদের মিডিয়া সেন্টারে।
                </p>
              </div>
            </div>

            <Button
              asChild
              className="shrink-0 w-full md:w-auto px-7 py-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-base shadow-lg shadow-emerald-600/25 gap-2"
            >
              <Link to="/media">
                <Images className="w-5 h-5" />
                <span>সফরের ছবি ও ভিডিও দেখুন</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ================= 3. TOUR HIGHLIGHTS / MEMORIES RECAP ================= */}
      <section className="py-16 sm:py-20 container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <Badge variant="outline" className="text-emerald-700 border-emerald-300 bg-emerald-50 px-3 py-1 font-semibold">
            সফরের স্মৃতি এক নজরে
          </Badge>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
            শিক্ষা সফরে যা যা ছিল
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            নিরাপদ যাতায়াত, মুক্ত আনন্দ ও সহপাঠীদের সাথে কাটানো মনোরম স্মৃতিগুলোর একটি ঝলক
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          <Card className="rounded-3xl border-slate-200/80 shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
                <Bus className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold">নিরাপদ যাতায়াত</CardTitle>
              <CardDescription>আরামদায়ক রিজার্ভ বাস সার্ভিস</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-slate-600 space-y-2">
              <p>• ছাত্র ও ছাত্রীদের জন্য সম্পূর্ণ আলাদা রিজার্ভ বাস।</p>
              <p>• মাদরাসা ক্যাম্পাস থেকে নির্ধারিত সময়ে যাত্রা ও ফিরিয়ে আনা হয়।</p>
              <p>• প্রতিটি বাসে দায়িত্বশীল ওস্তাদগণের সার্বক্ষণিক তদারকি।</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-slate-200/80 shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-3">
              <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center mb-3">
                <Compass className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold">রোমাঞ্চকর রাইড ও আনন্দ</CardTitle>
              <CardDescription>নন্দন পার্কের মনোরম পরিবেশ</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-slate-600 space-y-2">
              <p>• প্রাকৃতিক পরিবেশে মুক্ত আনন্দ ও ঘুরে দেখার সুযোগ।</p>
              <p>• আকর্ষণীয় রাইডে সহপাঠীদের সাথে রোমাঞ্চকর অভিজ্ঞতা।</p>
              <p>• স্মারক ফটো ও স্মৃতিময় মুহূর্ত বিনিময়।</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-amber-200 bg-amber-50/30 shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
                <Utensils className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold text-slate-900">দুপুরের বিশেষ আয়োজন</CardTitle>
              <CardDescription>স্বাস্থ্যসম্মত ও পুষ্টিকর খাবার</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-slate-700 space-y-1.5">
              <p className="font-semibold text-amber-900">• সুগন্ধি প্লেইন পোলাও</p>
              <p className="font-semibold text-amber-900">• স্পেশাল চিকেন রেজালা</p>
              <p>• ডিম, তাজা সালাদ ও পরিচ্ছন্ন পরিবেশ</p>
              <p>• বিশুদ্ধ পানি ও রিফ্রেশমেন্ট ব্যবস্থা</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-slate-200/80 shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
                <Shirt className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold">স্মারক স্মৃতি ও পরিচিতি</CardTitle>
              <CardDescription>একতা ও সহযোগিতার আদলে</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-slate-600 space-y-2">
              <p>• স্মারক টি-শার্ট ও ক্যাপসহ শৃঙ্খলাপূর্ণ উপস্থিতি।</p>
              <p>• শিক্ষক ও শিক্ষার্থীদের ঘনিষ্ঠ সম্পর্ক ও ভালোবাসা।</p>
              <p>• বর্তমান প্রজন্মের জন্য অভিজ্ঞতার নতুন পাঠ।</p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ================= 4. GRATITUDE CLOSING NOTE ================= */}
      <section className="pb-20 container mx-auto px-4">
        <div className="max-w-3xl mx-auto rounded-3xl bg-white border border-emerald-100 shadow-sm p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
            <Heart className="w-6 h-6" />
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center justify-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            <span>সকলকে আবারও আন্তরিক ধন্যবাদ</span>
          </h3>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            অভিভাবকদের আস্থা ও সহযোগিতা, শিক্ষক-কর্মচারীদের নিষ্ঠা ও শিক্ষার্থীদের শৃঙ্খলার কারণে বার্ষিক শিক্ষা সফর – ২০২৬ নির্বিঘ্নে ও সুন্দরভাবে সম্পন্ন হয়েছে। আমরা আল্লাহর কাছে শোকর জ্ঞাপন করি এবং ভবিষ্যতের সব আয়োজনে এমনই সক্রিয় অংশগ্রহণের প্রত্যাশা করি।
          </p>
        </div>
      </section>
    </div>
  );
}
