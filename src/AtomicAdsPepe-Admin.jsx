import React, { useState, useMemo } from "react";
import {
  LayoutDashboard, Users, Megaphone, Radio, Search, ArrowUpRight,
  Check, Clock, X, ChevronRight, CreditCard, Link2, Zap,
  Shield, LogOut, Copy, TrendingUp, UserPlus, ExternalLink,
  AlertCircle, Filter
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Mock data                                                          */
/* ------------------------------------------------------------------ */

const STATS = {
  totalSubscribers: 4821,
  totalAdvertisers: 612,
  totalPublishers: 4209,
};

const SUBSCRIBERS = [
  {
    referralId: "4821", name: "Ahmed_Traffic", binanceId: "552901847",
    role: "publisher", balance: 340, visitsCompleted: 1284, referrals: 7,
    campaigns: 0, status: "active", joined: "2026-06-02",
  },
  {
    referralId: "3390", name: "CryptoQueen_MA", binanceId: "118820044",
    role: "publisher", balance: 1180, visitsCompleted: 3021, referrals: 22,
    campaigns: 0, status: "active", joined: "2026-05-14",
  },
  {
    referralId: "5502", name: "AdMaster_KSA", binanceId: "990112233",
    role: "advertiser", balance: 0, visitsCompleted: 12, referrals: 1,
    campaigns: 3, status: "active", joined: "2026-06-20",
  },
  {
    referralId: "2109", name: "PepeFan_2026", binanceId: "", 
    role: "publisher", balance: 90, visitsCompleted: 210, referrals: 0,
    campaigns: 0, status: "flagged", joined: "2026-07-01",
  },
  {
    referralId: "6674", name: "TrafficBoost_DZ", binanceId: "445566778",
    role: "publisher", balance: 1000, visitsCompleted: 2890, referrals: 15,
    campaigns: 1, status: "active", joined: "2026-04-28",
  },
];

const WITHDRAWALS = [
  { id: "w1", referralId: "3390", name: "CryptoQueen_MA", binanceId: "118820044", amount: 1180, status: "pending", requestedAt: "قبل 20 دقيقة" },
  { id: "w2", referralId: "6674", name: "TrafficBoost_DZ", binanceId: "445566778", amount: 1000, status: "pending", requestedAt: "قبل 3 ساعات" },
  { id: "w3", referralId: "4821", name: "Ahmed_Traffic", binanceId: "552901847", amount: 1000, status: "completed", requestedAt: "أمس", completedAt: "أمس، 22:10" },
  { id: "w4", referralId: "2109", name: "PepeFan_2026", binanceId: "—", amount: 1000, status: "pending", requestedAt: "قبل يومين" },
];

const CAMPAIGNS_PENDING = [
  { id: "c1", advertiser: "AdMaster_KSA", url: "pepe-launcher.example", tier: "250 زيارة", price: 1, status: "pending" },
  { id: "c2", advertiser: "TrafficBoost_DZ", url: "defi-yield.example", tier: "500 زيارة", price: 2, status: "pending" },
];

function fmt(n) {
  return new Intl.NumberFormat("en-US").format(n);
}

/* ------------------------------------------------------------------ */
/*  Shared atoms                                                       */
/* ------------------------------------------------------------------ */

function Pill({ children, tone = "default" }) {
  const tones = {
    default: "bg-white/5 text-[#9FB3AA] border-white/10",
    green: "bg-[#3FFF6B]/10 text-[#3FFF6B] border-[#3FFF6B]/30",
    amber: "bg-[#F5B942]/10 text-[#F5B942] border-[#F5B942]/30",
    red: "bg-[#FF4D6D]/10 text-[#FF4D6D] border-[#FF4D6D]/30",
    teal: "bg-[#00D9C0]/10 text-[#00D9C0] border-[#00D9C0]/30",
  };
  return (
    <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full border whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-2xl bg-[#131A16] border border-white/10 p-4 flex-1 min-w-[150px]">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3`} style={{ background: `${accent}1A` }}>
        <Icon size={17} style={{ color: accent }} />
      </div>
      <p className="text-[24px] font-mono font-bold text-white tabular-nums leading-none">{fmt(value)}</p>
      <p className="text-[12px] text-[#7C9186] mt-1.5">{label}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  LOGIN                                                               */
/* ------------------------------------------------------------------ */

function AdminLogin({ onLogin }) {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    if (user.trim() && pass.trim()) {
      onLogin();
    } else {
      setError("أدخل اسم المستخدم وكلمة المرور");
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F0D] flex items-center justify-center px-5" dir="rtl">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#3FFF6B] flex items-center justify-center text-3xl mb-3">🐸</div>
          <h1 className="text-[20px] font-bold text-white" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            AtomicAds <span className="text-[#3FFF6B]">Admin</span>
          </h1>
          <p className="text-[12px] text-[#7C9186] mt-1">لوحة تحكم الإدارة</p>
        </div>

        <div className="rounded-2xl bg-[#131A16] border border-white/10 p-5">
          <label className="text-[12px] text-[#7C9186] font-mono block mb-1.5">اسم المستخدم</label>
          <input
            value={user}
            onChange={(e) => setUser(e.target.value)}
            className="w-full bg-black/30 border border-white/10 rounded-xl px-3.5 py-2.5 text-[13px] text-white outline-none focus:border-[#3FFF6B]/50 mb-3 font-mono"
            placeholder="admin"
            dir="ltr"
          />
          <label className="text-[12px] text-[#7C9186] font-mono block mb-1.5">كلمة المرور</label>
          <input
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            className="w-full bg-black/30 border border-white/10 rounded-xl px-3.5 py-2.5 text-[13px] text-white outline-none focus:border-[#3FFF6B]/50 font-mono"
            placeholder="••••••••"
            dir="ltr"
          />
          {error && <p className="text-[11.5px] text-[#FF4D6D] mt-2">{error}</p>}
          <button
            onClick={submit}
            className="w-full mt-5 rounded-xl py-3 bg-[#3FFF6B] text-[#0B0F0D] font-semibold text-[14px]"
          >
            تسجيل الدخول
          </button>
        </div>
        <p className="text-[11px] text-[#5A6E64] text-center mt-4 leading-relaxed">
          هذه لوحة تجريبية (Prototype) — المصادقة الحقيقية وربط قاعدة البيانات يتطلبان نظاماً خلفياً.
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  OVERVIEW                                                            */
/* ------------------------------------------------------------------ */

function Overview() {
  const pendingWithdrawals = WITHDRAWALS.filter((w) => w.status === "pending").length;
  const pendingCampaigns = CAMPAIGNS_PENDING.length;

  return (
    <div className="p-5 pb-24">
      <h1 className="text-[20px] font-bold text-white mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
        نظرة عامة
      </h1>
      <p className="text-[13px] text-[#7C9186] mb-5">ملخص حالة المنصة اليوم</p>

      <div className="flex flex-wrap gap-3">
        <StatCard icon={Users} label="إجمالي المشتركين" value={STATS.totalSubscribers} accent="#3FFF6B" />
        <StatCard icon={Megaphone} label="المعلنون" value={STATS.totalAdvertisers} accent="#00D9C0" />
        <StatCard icon={Radio} label="الناشرون" value={STATS.totalPublishers} accent="#F5B942" />
      </div>

      {/* alerts */}
      <div className="mt-5 flex flex-col gap-2.5">
        {pendingWithdrawals > 0 && (
          <div className="rounded-2xl bg-[#F5B942]/5 border border-[#F5B942]/20 p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#F5B942]/10 flex items-center justify-center shrink-0">
              <Clock size={16} className="text-[#F5B942]" />
            </div>
            <div className="flex-1">
              <p className="text-[13px] text-white font-semibold">{pendingWithdrawals} طلب سحب بانتظار الدفع اليدوي</p>
              <p className="text-[11.5px] text-[#7C9186] mt-0.5">راجعها من تبويب السحوبات</p>
            </div>
            <ChevronRight size={16} className="text-[#7C9186] rotate-180" />
          </div>
        )}
        {pendingCampaigns > 0 && (
          <div className="rounded-2xl bg-[#00D9C0]/5 border border-[#00D9C0]/20 p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#00D9C0]/10 flex items-center justify-center shrink-0">
              <Megaphone size={16} className="text-[#00D9C0]" />
            </div>
            <div className="flex-1">
              <p className="text-[13px] text-white font-semibold">{pendingCampaigns} حملة بانتظار تأكيد الدفع</p>
              <p className="text-[11.5px] text-[#7C9186] mt-0.5">راجعها من تبويب الحملات</p>
            </div>
            <ChevronRight size={16} className="text-[#7C9186] rotate-180" />
          </div>
        )}
      </div>

      <div className="mt-6">
        <h3 className="text-[14px] font-semibold text-white mb-3">آخر التسجيلات</h3>
        <div className="flex flex-col gap-2">
          {SUBSCRIBERS.slice(0, 4).map((s) => (
            <div key={s.referralId} className="flex items-center gap-3 rounded-xl bg-[#131A16] border border-white/5 px-3.5 py-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3FFF6B]/30 to-[#00D9C0]/30 flex items-center justify-center text-[13px]">🐸</div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] text-white truncate">{s.name}</p>
                <p className="text-[11px] text-[#7C9186] font-mono">#{s.referralId} · {s.joined}</p>
              </div>
              <Pill tone={s.role === "advertiser" ? "teal" : "green"}>{s.role === "advertiser" ? "معلن" : "ناشر"}</Pill>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  SUBSCRIBER SEARCH                                                   */
/* ------------------------------------------------------------------ */

function SubscriberSearch() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return SUBSCRIBERS.filter((s) => s.referralId.includes(query.trim()));
  }, [query]);

  if (selected) {
    return <SubscriberProfile subscriber={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <div className="p-5 pb-24">
      <h1 className="text-[20px] font-bold text-white mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
        البحث عن مشترك
      </h1>
      <p className="text-[13px] text-[#7C9186] mb-4">ابحث برقم الإحالة (Referral ID)</p>

      <div className="flex items-center gap-2 bg-[#131A16] border border-white/10 rounded-xl px-3.5 py-3 focus-within:border-[#3FFF6B]/50">
        <Search size={16} className="text-[#7C9186] shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value.replace(/[^0-9]/g, ""))}
          placeholder="مثال: 4821"
          inputMode="numeric"
          dir="ltr"
          className="bg-transparent outline-none text-[14px] text-white flex-1 placeholder:text-[#4A5C52] font-mono"
        />
      </div>

      {query.trim() && (
        <div className="mt-4 flex flex-col gap-2">
          {results.length === 0 ? (
            <p className="text-[12.5px] text-[#7C9186] text-center py-6">لا يوجد مشترك بهذا الرقم</p>
          ) : (
            results.map((s) => (
              <button
                key={s.referralId}
                onClick={() => setSelected(s)}
                className="flex items-center gap-3 rounded-xl bg-[#131A16] border border-white/10 px-3.5 py-3 text-right"
              >
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#3FFF6B]/30 to-[#00D9C0]/30 flex items-center justify-center text-[14px]">🐸</div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] text-white truncate">{s.name}</p>
                  <p className="text-[11px] text-[#7C9186] font-mono">#{s.referralId}</p>
                </div>
                <Pill tone={s.status === "active" ? "green" : "red"}>{s.status === "active" ? "نشط" : "مُعلَّم"}</Pill>
                <ChevronRight size={15} className="text-[#5A6E64] rotate-180 shrink-0" />
              </button>
            ))
          )}
        </div>
      )}

      {!query.trim() && (
        <div className="mt-6 rounded-2xl border border-dashed border-white/10 p-6 text-center">
          <Search size={22} className="text-[#3A473F] mx-auto mb-2" />
          <p className="text-[12.5px] text-[#5A6E64]">أدخل رقم الإحالة لعرض ملف المشترك الكامل</p>
        </div>
      )}
    </div>
  );
}

function SubscriberProfile({ subscriber: s, onBack }) {
  return (
    <div className="p-5 pb-24">
      <button onClick={onBack} className="flex items-center gap-1.5 text-[13px] text-[#7C9186] mb-4">
        <ChevronRight size={16} className="rotate-180" /> رجوع للبحث
      </button>

      <div className="rounded-2xl bg-[#131A16] border border-white/10 p-5">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#3FFF6B]/30 to-[#00D9C0]/30 flex items-center justify-center text-2xl">🐸</div>
          <div className="flex-1">
            <p className="text-[16px] font-bold text-white">{s.name}</p>
            <p className="text-[12px] text-[#7C9186] font-mono">#{s.referralId} · عضو منذ {s.joined}</p>
          </div>
          <Pill tone={s.status === "active" ? "green" : "red"}>{s.status === "active" ? "نشط" : "مُعلَّم"}</Pill>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-4">
        <InfoCard icon={CreditCard} label="الرصيد الحالي" value={`${fmt(s.balance)} PEPE`} accent="#3FFF6B" />
        <InfoCard icon={Zap} label="الزيارات المكتملة" value={fmt(s.visitsCompleted)} accent="#00D9C0" />
        <InfoCard icon={UserPlus} label="عدد الإحالات" value={fmt(s.referrals)} accent="#F5B942" />
        <InfoCard icon={Megaphone} label="الحملات" value={fmt(s.campaigns)} accent="#FF4D6D" />
      </div>

      <div className="mt-4 rounded-2xl bg-[#131A16] border border-white/10 p-4">
        <div className="flex items-center gap-2 mb-2">
          <Shield size={14} className="text-[#7C9186]" />
          <span className="text-[12.5px] text-[#7C9186] font-mono">الدور</span>
        </div>
        <Pill tone={s.role === "advertiser" ? "teal" : "green"}>{s.role === "advertiser" ? "معلن" : "ناشر"}</Pill>
      </div>

      <div className="mt-3 rounded-2xl bg-[#131A16] border border-white/10 p-4">
        <div className="flex items-center gap-2 mb-2">
          <CreditCard size={14} className="text-[#7C9186]" />
          <span className="text-[12.5px] text-[#7C9186] font-mono">Binance ID</span>
        </div>
        {s.binanceId ? (
          <span className="text-[15px] text-white font-mono" dir="ltr">{s.binanceId}</span>
        ) : (
          <Pill tone="red">لم يُضف بعد</Pill>
        )}
      </div>

      <div className="mt-5 flex gap-2">
        <button className="flex-1 rounded-xl py-3 border border-[#FF4D6D]/30 bg-[#FF4D6D]/5 text-[#FF4D6D] text-[13px] font-semibold">
          {s.status === "active" ? "تعليق الحساب" : "إعادة تفعيل"}
        </button>
        <button className="flex-1 rounded-xl py-3 border border-white/10 bg-white/5 text-[#9FB3AA] text-[13px] font-semibold">
          سجل المعاملات
        </button>
      </div>
    </div>
  );
}

function InfoCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-2xl bg-[#131A16] border border-white/10 p-4">
      <Icon size={15} style={{ color: accent }} className="mb-2" />
      <p className="text-[16px] font-mono font-bold text-white">{value}</p>
      <p className="text-[11px] text-[#7C9186] mt-0.5">{label}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  WITHDRAWALS (manual payout)                                        */
/* ------------------------------------------------------------------ */

function WithdrawalsPanel() {
  const [items, setItems] = useState(WITHDRAWALS);
  const [filter, setFilter] = useState("pending");

  const markPaid = (id) => {
    setItems((list) => list.map((w) => (w.id === id ? { ...w, status: "completed", completedAt: "الآن" } : w)));
  };

  const filtered = items.filter((w) => (filter === "all" ? true : w.status === filter));

  return (
    <div className="p-5 pb-24">
      <h1 className="text-[20px] font-bold text-white mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
        طلبات السحب
      </h1>
      <p className="text-[13px] text-[#7C9186] mb-4">دفع يدوي عبر Binance — أكّد بعد التحويل الفعلي</p>

      <div className="flex gap-2 mb-4">
        {[
          { key: "pending", label: "قيد الانتظار" },
          { key: "completed", label: "مكتملة" },
          { key: "all", label: "الكل" },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-mono border transition
              ${filter === f.key ? "bg-[#3FFF6B]/10 border-[#3FFF6B]/40 text-[#3FFF6B]" : "bg-white/5 border-white/10 text-[#7C9186]"}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        {filtered.map((w) => (
          <div key={w.id} className="rounded-2xl bg-[#131A16] border border-white/10 p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[14px] font-semibold text-white">{w.name}</p>
                <p className="text-[11px] text-[#7C9186] font-mono">#{w.referralId} · {w.requestedAt}</p>
              </div>
              <Pill tone={w.status === "pending" ? "amber" : "green"}>
                {w.status === "pending" ? "قيد الانتظار" : "مكتمل"}
              </Pill>
            </div>

            <div className="mt-3 flex items-center justify-between bg-black/30 rounded-xl px-3.5 py-2.5 border border-white/5">
              <span className="text-[11.5px] text-[#7C9186] font-mono">Binance ID</span>
              <span className="text-[13.5px] text-white font-mono" dir="ltr">{w.binanceId}</span>
            </div>

            <div className="flex items-center justify-between mt-3">
              <span className="text-[20px] font-mono font-bold text-[#3FFF6B]">{fmt(w.amount)} PEPE</span>
              {w.status === "pending" ? (
                <button
                  onClick={() => markPaid(w.id)}
                  className="rounded-lg px-4 py-2 bg-[#3FFF6B] text-[#0B0F0D] text-[12.5px] font-semibold flex items-center gap-1.5"
                >
                  <Check size={14} /> تأكيد الدفع
                </button>
              ) : (
                <span className="text-[11px] text-[#7C9186] font-mono flex items-center gap-1">
                  <Check size={13} className="text-[#3FFF6B]" /> {w.completedAt}
                </span>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-[12.5px] text-[#7C9186] text-center py-8">لا توجد طلبات في هذا التصنيف</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  CAMPAIGNS (payment confirmation)                                   */
/* ------------------------------------------------------------------ */

function CampaignsPanel() {
  const [items, setItems] = useState(CAMPAIGNS_PENDING);

  const approve = (id) => setItems((list) => list.filter((c) => c.id !== id));

  return (
    <div className="p-5 pb-24">
      <h1 className="text-[20px] font-bold text-white mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
        حملات بانتظار التأكيد
      </h1>
      <p className="text-[13px] text-[#7C9186] mb-4">تحقق من استلام الدفع على Binance ID: <span className="font-mono text-white" dir="ltr">481728099</span> قبل التفعيل</p>

      <div className="flex flex-col gap-3">
        {items.map((c) => (
          <div key={c.id} className="rounded-2xl bg-[#131A16] border border-white/10 p-4">
            <div className="flex items-center justify-between">
              <p className="text-[14px] font-semibold text-white">{c.advertiser}</p>
              <span className="text-[16px] font-mono font-bold text-[#3FFF6B]">${c.price.toFixed(2)}</span>
            </div>
            <p className="text-[12px] text-[#7C9186] font-mono mt-1" dir="ltr">{c.url}</p>
            <div className="flex items-center justify-between mt-3">
              <Pill tone="teal">{c.tier}</Pill>
              <button
                onClick={() => approve(c.id)}
                className="rounded-lg px-4 py-2 bg-[#3FFF6B] text-[#0B0F0D] text-[12.5px] font-semibold flex items-center gap-1.5"
              >
                <Check size={14} /> تأكيد وتفعيل
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-[12.5px] text-[#7C9186] text-center py-8">لا توجد حملات بانتظار المراجعة</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  APP SHELL                                                          */
/* ------------------------------------------------------------------ */

const NAV = [
  { key: "overview", label: "نظرة عامة", icon: LayoutDashboard },
  { key: "search", label: "المشتركون", icon: Search },
  { key: "withdrawals", label: "السحوبات", icon: ArrowUpRight },
  { key: "campaigns", label: "الحملات", icon: Megaphone },
];

export default function AdminApp() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [tab, setTab] = useState("overview");

  if (!loggedIn) return <AdminLogin onLogin={() => setLoggedIn(true)} />;

  return (
    <div dir="rtl" className="min-h-screen bg-[#0B0F0D]" style={{ fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        * { font-family: 'Inter', sans-serif; }
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        body { -webkit-tap-highlight-color: transparent; }
      `}</style>

      <div className="max-w-md mx-auto min-h-screen relative bg-[#0B0F0D]">
        <div className="flex items-center justify-between px-5 pt-4 pb-1">
          <div className="flex items-center gap-1.5">
            <div className="w-7 h-7 rounded-full bg-[#3FFF6B] flex items-center justify-center text-[14px]">🐸</div>
            <span className="text-[14px] font-bold text-white tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              AtomicAds <span className="text-[#3FFF6B]">Admin</span>
            </span>
          </div>
          <button onClick={() => setLoggedIn(false)} className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
            <LogOut size={14} className="text-[#7C9186]" />
          </button>
        </div>

        {tab === "overview" && <Overview />}
        {tab === "search" && <SubscriberSearch />}
        {tab === "withdrawals" && <WithdrawalsPanel />}
        {tab === "campaigns" && <CampaignsPanel />}

        <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto">
          <div className="bg-[#0F1512]/95 backdrop-blur border-t border-white/10 px-2 pt-2 pb-3 flex justify-around">
            {NAV.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button key={key} onClick={() => setTab(key)} className="flex flex-col items-center gap-1 px-2.5 py-1 relative">
                  <Icon size={19} className={active ? "text-[#3FFF6B]" : "text-[#5A6E64]"} strokeWidth={active ? 2.4 : 2} />
                  <span className={`text-[9.5px] font-medium ${active ? "text-[#3FFF6B]" : "text-[#5A6E64]"}`}>{label}</span>
                  {active && <div className="absolute -top-2 w-1 h-1 rounded-full bg-[#3FFF6B]" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
