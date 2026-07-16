import React, { useState, useEffect, useRef, useCallback } from "react";
import AuthScreen from "./components/AuthScreen";
import { getActiveSurfLinks, recordSurfVisit } from "./services/surfService";
import { isTelegramWebApp, loginWithTelegram } from "./services/telegramAuth";
import { auth } from "./firebase/config";
import {
  Home, Zap, Megaphone, Wallet, User, Plus, ExternalLink,
  ArrowUpRight, ArrowDownRight, Clock, TrendingUp, Link2,
  X, Check, ChevronRight, Repeat, Image as ImageIcon,
  Copy, Shield, Sparkles, Play, Pause, ArrowLeft, CreditCard, AlertCircle
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Mock data & helpers                                               */
/* ------------------------------------------------------------------ */

const CAMPAIGN_TIERS = [
  { visits: 100, price: 0.5 },
  { visits: 250, price: 1 },
  { visits: 500, price: 2 },
];

const CREDIT_PER_SURF = 10; // PEPE per link surfed
const CASHOUT_THRESHOLD = 1000; // PEPE
const APP_BINANCE_ID = "481728099"; // معرف بينانس الخاص بالتطبيق لاستقبال الدفعات

const seedAds = [
  { id: "a1", url: "https://cryptonews-daily.example", title: "CryptoNews Daily", banner: true, visitsLeft: 63, visitsTotal: 100 },
  { id: "a2", url: "https://nftmarket-x.example", title: "NFT Market X", banner: false, visitsLeft: 210, visitsTotal: 250 },
  { id: "a3", url: "https://defi-yield-farm.example", title: "DeFi Yield Farm", banner: true, visitsLeft: 480, visitsTotal: 500 },
  { id: "a4", url: "https://memecoin-launcher.example", title: "Memecoin Launcher", banner: true, visitsLeft: 88, visitsTotal: 100 },
  { id: "a5", url: "https://pepe-swap-dex.example", title: "PepeSwap DEX", banner: false, visitsLeft: 5, visitsTotal: 250 },
];

const seedActivity = [
  { id: "t1", type: "surf", label: "زيارة رابط CryptoNews Daily", amount: 10, time: "قبل 4 دقائق" },
  { id: "t2", type: "surf", label: "زيارة رابط NFT Market X", amount: 10, time: "قبل 12 دقيقة" },
  { id: "t3", type: "campaign", label: "شراء حملة 250 زيارة", amount: -1, time: "أمس، 21:04" },
  { id: "t4", type: "surf", label: "زيارة رابط DeFi Yield Farm", amount: 10, time: "أمس، 18:47" },
  { id: "t5", type: "boost", label: "تحويل رصيد إلى زيارات (Smart Link)", amount: -500, time: "قبل يومين" },
];

function fmt(n) {
  return new Intl.NumberFormat("en-US").format(n);
}

/* ------------------------------------------------------------------ */
/*  Shared UI atoms                                                    */
/* ------------------------------------------------------------------ */

function PepeMark({ size = 22 }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full bg-[#3FFF6B] flex items-center justify-center shrink-0"
    >
      <span style={{ fontSize: size * 0.55 }} className="leading-none">🐸</span>
    </div>
  );
}

function Pill({ children, tone = "default" }) {
  const tones = {
    default: "bg-white/5 text-[#9FB3AA] border-white/10",
    green: "bg-[#3FFF6B]/10 text-[#3FFF6B] border-[#3FFF6B]/30",
    teal: "bg-[#00D9C0]/10 text-[#00D9C0] border-[#00D9C0]/30",
    red: "bg-[#FF4D6D]/10 text-[#FF4D6D] border-[#FF4D6D]/30",
  };
  return (
    <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full border ${tones[tone]}`}>
      {children}
    </span>
  );
}

function ScreenHeader({ title, subtitle, right }) {
  return (
    <div className="flex items-start justify-between px-5 pt-6 pb-4">
      <div>
        <h1 className="text-[22px] font-bold text-white tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
          {title}
        </h1>
        {subtitle && <p className="text-[13px] text-[#7C9186] mt-0.5">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  HOME                                                                */
/* ------------------------------------------------------------------ */

function HomeScreen({ balance, smartLink, onCopyLink, copied, goSurf, goAds, referralLink, onCopyReferral, copiedReferral, referralCount }) {
  return (
    <div className="pb-24">
      <ScreenHeader
        subtitle="أهلاً بعودتك"
        title="نظرة عامة"
        right={
          <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
            <User size={16} className="text-[#7C9186]" />
          </div>
        }
      />

      {/* Balance card - signature element */}
      <div className="mx-5 rounded-3xl relative overflow-hidden p-5 border border-[#3FFF6B]/20"
        style={{ background: "radial-gradient(120% 140% at 15% -10%, rgba(63,255,107,0.16), transparent 55%), #10160F" }}>
        <div className="flex items-center gap-2 mb-1">
          <PepeMark size={18} />
          <span className="text-[12px] text-[#7C9186] font-mono">رصيدك</span>
        </div>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-[38px] font-bold text-white font-mono tabular-nums leading-none">{fmt(balance)}</span>
          <span className="text-[15px] text-[#3FFF6B] font-mono">PEPE</span>
        </div>

        {/* progress to cashout threshold */}
        <div className="mt-4">
          <div className="flex justify-between text-[11px] text-[#7C9186] font-mono mb-1.5">
            <span>التقدم نحو السحب</span>
            <span>{fmt(balance)} / {fmt(CASHOUT_THRESHOLD)}</span>
          </div>
          <div className="h-2 rounded-full bg-white/5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#3FFF6B] to-[#00D9C0] transition-all"
              style={{ width: `${Math.min(100, (balance / CASHOUT_THRESHOLD) * 100)}%` }}
            />
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            disabled={balance < CASHOUT_THRESHOLD}
            className={`flex-1 rounded-xl py-2.5 text-[13px] font-semibold flex items-center justify-center gap-1.5 transition
              ${balance >= CASHOUT_THRESHOLD
                ? "bg-[#3FFF6B] text-[#0B0F0D]"
                : "bg-white/5 text-[#5A6E64] cursor-not-allowed"}`}
          >
            <ArrowUpRight size={15} /> سحب الأرباح
          </button>
          <button className="flex-1 rounded-xl py-2.5 text-[13px] font-semibold flex items-center justify-center gap-1.5 border border-[#00D9C0]/30 text-[#00D9C0] bg-[#00D9C0]/5">
            <Repeat size={15} /> تحويل لزيارات
          </button>
        </div>
      </div>

      {/* quick actions */}
      <div className="grid grid-cols-2 gap-3 px-5 mt-5">
        <button onClick={goSurf} className="rounded-2xl p-4 bg-[#131A16] border border-white/10 text-right active:scale-[0.98] transition">
          <div className="w-9 h-9 rounded-xl bg-[#3FFF6B]/10 flex items-center justify-center mb-3">
            <Zap size={17} className="text-[#3FFF6B]" />
          </div>
          <p className="text-[14px] font-semibold text-white">تصفح آلي</p>
          <p className="text-[11px] text-[#7C9186] mt-0.5 font-mono">+{CREDIT_PER_SURF} PEPE / زيارة</p>
        </button>
        <button onClick={goAds} className="rounded-2xl p-4 bg-[#131A16] border border-white/10 text-right active:scale-[0.98] transition">
          <div className="w-9 h-9 rounded-xl bg-[#00D9C0]/10 flex items-center justify-center mb-3">
            <Megaphone size={17} className="text-[#00D9C0]" />
          </div>
          <p className="text-[14px] font-semibold text-white">أضف حملة</p>
          <p className="text-[11px] text-[#7C9186] mt-0.5 font-mono">من 0.5$</p>
        </button>
      </div>

      {/* smart link card */}
      <div className="mx-5 mt-5 rounded-2xl p-4 bg-[#131A16] border border-white/10">
        <div className="flex items-center gap-2 mb-2">
          <Link2 size={15} className="text-[#3FFF6B]" />
          <span className="text-[13px] font-semibold text-white">رابطك الذكي (Smart Link)</span>
        </div>
        <div className="flex items-center gap-2 bg-black/30 rounded-xl px-3 py-2.5 border border-white/5">
          <span className="text-[12px] text-[#9FB3AA] font-mono truncate flex-1">{smartLink}</span>
          <button onClick={onCopyLink} className="shrink-0 text-[#3FFF6B]">
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
        <p className="text-[11px] text-[#7C9186] mt-2 leading-relaxed">
          روّج لهذا الرابط — الزوار يُحسبون تلقائياً كزيارات لحسابك، ويمكنك شراء المزيد منها برصيد PEPE.
        </p>
      </div>

      {/* referral card */}
      <div className="mx-5 mt-4 rounded-2xl p-4 bg-[#131A16] border border-white/10">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-[#00D9C0]" />
            <span className="text-[13px] font-semibold text-white">رابط الإحالة</span>
          </div>
          <Pill tone="teal">+2 PEPE / إحالة</Pill>
        </div>
        <div className="flex items-center gap-2 bg-black/30 rounded-xl px-3 py-2.5 border border-white/5">
          <span className="text-[12px] text-[#9FB3AA] font-mono truncate flex-1" dir="ltr">{referralLink}</span>
          <button onClick={onCopyReferral} className="shrink-0 text-[#00D9C0]">
            {copiedReferral ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
        <p className="text-[11px] text-[#7C9186] mt-2 leading-relaxed">
          كل شخص يسجّل عبر رابطك يمنحك 2 PEPE فوراً — لديك {fmt(referralCount)} إحالة حتى الآن.
        </p>
      </div>

      {/* recent activity preview */}
      <div className="mt-6 px-5 flex items-center justify-between">
        <h3 className="text-[14px] font-semibold text-white">آخر النشاطات</h3>
        <span className="text-[12px] text-[#3FFF6B]">عرض الكل</span>
      </div>
      <div className="mt-3 px-5 flex flex-col gap-2">
        {seedActivity.slice(0, 3).map((t) => (
          <ActivityRow key={t.id} tx={t} />
        ))}
      </div>
    </div>
  );
}

function ActivityRow({ tx }) {
  const isPositive = tx.amount > 0;
  const icon = tx.type === "surf" ? Zap : tx.type === "campaign" ? Megaphone : Repeat;
  const Icon = icon;
  return (
    <div className="flex items-center gap-3 bg-[#131A16] border border-white/5 rounded-xl px-3.5 py-3">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isPositive ? "bg-[#3FFF6B]/10" : "bg-[#FF4D6D]/10"}`}>
        <Icon size={14} className={isPositive ? "text-[#3FFF6B]" : "text-[#FF4D6D]"} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] text-white truncate">{tx.label}</p>
        <p className="text-[11px] text-[#7C9186] mt-0.5">{tx.time}</p>
      </div>
      <span className={`text-[13px] font-mono font-semibold shrink-0 ${isPositive ? "text-[#3FFF6B]" : "text-[#FF4D6D]"}`}>
        {isPositive ? "+" : ""}{fmt(tx.amount)}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  AUTO SURF                                                          */
/* ------------------------------------------------------------------ */

function SurfScreen({ balance, setBalance, onEarn, userUid, idToken }) {
  const [running, setRunning] = useState(false);
  const [queue, setQueue] = useState([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [idx, setIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [earnedSession, setEarnedSession] = useState(0);
  const [flash, setFlash] = useState(false);
  const timerRef = useRef(null);
  const windowRef = useRef(null);

  useEffect(() => {
    getActiveSurfLinks(idToken).then((links) => {
      setQueue(links);
      setLoadingLinks(false);
    }).catch((err) => {
      console.error("فشل تحميل الروابط:", err);
      setLoadingLinks(false);
    });
  }, [idToken]);

  const current = queue[idx % queue.length];
  const DURATION = 15;

  const openRealTab = useCallback((url) => {
    if (window.Telegram?.WebApp?.openLink) {
      try {
        window.Telegram.WebApp.openLink(url, { try_instant_view: false });
        return;
      } catch (e) {
        console.error("فشل فتح الرابط عبر Telegram WebApp:", e);
      }
    }
    try {
      if (windowRef.current && !windowRef.current.closed) {
        windowRef.current.close();
      }
      windowRef.current = window.open(url, "atomicads_surf_tab");
    } catch (e) {
      console.error("فشل فتح التبويب:", e);
    }
  }, []);

  useEffect(() => {
    if (!running || !current) return;
    openRealTab(current.url);
    setSecondsLeft(DURATION);
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          recordSurfVisit({ uid: userUid, linkId: current.id, idToken })
            .then((reward) => {
              setBalance((b) => b + reward);
              setEarnedSession((e) => e + reward);
              setFlash(true);
              setTimeout(() => setFlash(false), 500);
            })
            .catch((err) => {
              console.error("فشل تسجيل الزيارة:", err);
            });
          setIdx((i) => (i + 1) % queue.length);
          return DURATION;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, idx]);

  useEffect(() => {
    if (!running && windowRef.current && !windowRef.current.closed) {
      windowRef.current.close();
      windowRef.current = null;
    }
  }, [running]);

  const toggle = () => setRunning((r) => !r);
  const progress = ((DURATION - secondsLeft) / DURATION) * 100;

  return (
    <div className="pb-24">
      <ScreenHeader title="التصفح الآلي" subtitle="اكسب PEPE من كل زيارة تلقائية" />

      <div className="mx-5">
        {/* circular timer - signature element */}
        <div className="rounded-3xl border border-white/10 bg-[#131A16] p-6 flex flex-col items-center relative overflow-hidden">
          {flash && (
            <div className="absolute inset-0 bg-[#3FFF6B]/10 pointer-events-none animate-pulse" />
          )}

          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg width="176" height="176" className="-rotate-90">
              <circle cx="88" cy="88" r="78" stroke="#1D2620" strokeWidth="10" fill="none" />
              <circle
                cx="88" cy="88" r="78"
                stroke="#3FFF6B" strokeWidth="10" fill="none"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 78}
                strokeDashoffset={2 * Math.PI * 78 * (1 - progress / 100)}
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-4xl">🐸</span>
              <span className="font-mono text-[22px] font-bold text-white mt-1 tabular-nums">
                {running ? `${secondsLeft}s` : "—"}
              </span>
            </div>
          </div>

          <button
            onClick={toggle}
            className={`mt-5 w-full rounded-2xl py-3.5 font-semibold text-[15px] flex items-center justify-center gap-2 transition
              ${running ? "bg-white/5 text-[#FF4D6D] border border-[#FF4D6D]/30" : "bg-[#3FFF6B] text-[#0B0F0D]"}`}
          >
            {running ? <><Pause size={17} /> إيقاف التصفح</> : <><Play size={17} /> بدء التصفح الآلي</>}
          </button>

          <div className="mt-4 w-full grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-black/30 border border-white/5 px-3 py-2.5 text-center">
              <p className="text-[11px] text-[#7C9186] font-mono">أرباح الجلسة</p>
              <p className="text-[16px] font-mono font-bold text-[#3FFF6B] mt-0.5">+{fmt(earnedSession)}</p>
            </div>
            <div className="rounded-xl bg-black/30 border border-white/5 px-3 py-2.5 text-center">
              <p className="text-[11px] text-[#7C9186] font-mono">لكل زيارة</p>
              <p className="text-[16px] font-mono font-bold text-white mt-0.5">{CREDIT_PER_SURF} PEPE</p>
            </div>
          </div>
        </div>

        {/* current link being surfed */}
        {current && (
          <div className="mt-4 rounded-2xl bg-[#131A16] border border-white/10 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] text-[#7C9186] font-mono">الرابط الحالي</span>
              <Pill tone={running ? "green" : "default"}>{running ? "قيد التصفح" : "متوقف"}</Pill>
            </div>
            <div className="flex items-center gap-2">
              <ExternalLink size={14} className="text-[#00D9C0] shrink-0" />
              <span className="text-[13px] text-white truncate">{current.title}</span>
            </div>
            <p className="text-[11px] text-[#5A6E64] mt-1 font-mono truncate">{current.url}</p>
            {current.banner && (
              <div className="mt-3 rounded-lg overflow-hidden border border-white/10 h-16 bg-gradient-to-l from-[#00D9C0]/20 to-[#3FFF6B]/20 flex items-center justify-center gap-2">
                <ImageIcon size={14} className="text-[#7C9186]" />
                <span className="text-[11px] text-[#7C9186]">بانر إعلاني للحملة</span>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 rounded-xl bg-[#FF4D6D]/5 border border-[#FF4D6D]/20 p-3.5 flex gap-2.5">
          <Shield size={15} className="text-[#FF4D6D] shrink-0 mt-0.5" />
          <p className="text-[11.5px] text-[#B98F96] leading-relaxed">
            يفتح التصفح الآلي روابط حقيقية في تبويب جديد. تأكد من تفعيل السماح بالنوافذ المنبثقة (pop-ups) في المتصفح لعمل الميزة بشكل صحيح.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  ADVERTISERS (ADD CAMPAIGN)                                        */
function AdsScreen({ balance, setBalance, user }) {
  const [url, setUrl] = useState("");
  const [wantsBanner, setWantsBanner] = useState(false);
  const [tierIdx, setTierIdx] = useState(1);
  const [myCampaigns, setMyCampaigns] = useState([]);
  const [toast, setToast] = useState("");
  const [showPay, setShowPay] = useState(false);
  const [payerBinanceId, setPayerBinanceId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const tier = CAMPAIGN_TIERS[tierIdx];

  const openPayModal = () => {
    if (!url.trim()) {
      setToast("أدخل رابطاً صالحاً أولاً");
      setTimeout(() => setToast(""), 2000);
      return;
    }
    setShowPay(true);
  };

  const confirmPaid = async () => {
    if (!user) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const { createCampaignWithPaymentNotice } = await import("./services/campaignService");
      const advertiserName = user.displayName || user.email || "معلن";
      await createCampaignWithPaymentNotice({
        advertiserUid: user.uid,
        advertiserName,
        url: url.trim(),
        banner: wantsBanner,
        tier,
        payerBinanceId: payerBinanceId.trim() || "غير محدد",
      });
      const cleanUrl = url.trim().replace(/^https?:\/\//, "").split("/")[0];
      const camp = {
        id: "local-" + Date.now(),
        url: url.trim(),
        title: cleanUrl,
        banner: wantsBanner,
        visitsLeft: tier.visits,
        visitsTotal: tier.visits,
        status: "pending",
      };
      setMyCampaigns((c) => [camp, ...c]);
      setUrl("");
      setPayerBinanceId("");
      setShowPay(false);
      setToast("تم إرسال الحملة — بانتظار تأكيد استلام الدفع");
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setSubmitError(e.message || "فشل إرسال الحملة");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-24">
      <ScreenHeader title="أضف حملة" subtitle="روّج لرابطك عبر شبكة الناشرين" />

      <div className="mx-5">
        <label className="text-[12px] text-[#7C9186] font-mono block mb-2">رابط الوجهة</label>
        <div className="flex items-center gap-2 bg-[#131A16] border border-white/10 rounded-xl px-3.5 py-3 focus-within:border-[#3FFF6B]/50 transition">
          <Link2 size={15} className="text-[#7C9186] shrink-0" />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/your-page"
            className="bg-transparent outline-none text-[13px] text-white flex-1 placeholder:text-[#4A5C52] font-mono"
            dir="ltr"
          />
        </div>

        <button
          onClick={() => setWantsBanner((b) => !b)}
          className="mt-3 w-full flex items-center justify-between bg-[#131A16] border border-white/10 rounded-xl px-3.5 py-3"
        >
          <div className="flex items-center gap-2.5">
            <ImageIcon size={15} className="text-[#00D9C0]" />
            <div className="text-right">
              <p className="text-[13px] text-white">إضافة بانر إعلاني</p>
              <p className="text-[10.5px] text-[#7C9186]">يظهر البانر للناشرين أثناء التصفح الآلي</p>
            </div>
          </div>
          <div className={`w-10 h-6 rounded-full p-0.5 transition ${wantsBanner ? "bg-[#3FFF6B]" : "bg-white/10"}`}>
            <div className={`w-5 h-5 rounded-full bg-[#0B0F0D] transition-transform ${wantsBanner ? "-translate-x-4" : "translate-x-0"}`} />
          </div>
        </button>

        <p className="text-[12px] text-[#7C9186] font-mono mt-5 mb-2">اختر باقة الزيارات</p>
        <div className="flex flex-col gap-2.5">
          {CAMPAIGN_TIERS.map((t, i) => (
            <button
              key={t.visits}
              onClick={() => setTierIdx(i)}
              className={`flex items-center justify-between rounded-xl px-4 py-3.5 border transition ${tierIdx === i ? "bg-[#3FFF6B]/10 border-[#3FFF6B]/50" : "bg-[#131A16] border-white/10"}`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${tierIdx === i ? "border-[#3FFF6B]" : "border-white/20"}`}>
                  {tierIdx === i && <div className="w-2 h-2 rounded-full bg-[#3FFF6B]" />}
                </div>
                <div className="text-right">
                  <p className="text-[14px] font-semibold text-white font-mono">{fmt(t.visits)} زيارة</p>
                  <p className="text-[10.5px] text-[#7C9186] font-mono">{(t.price / t.visits * 1000).toFixed(2)}$ لكل 1000 زيارة</p>
                </div>
              </div>
              <span className="text-[16px] font-mono font-bold text-[#3FFF6B]">${t.price.toFixed(2)}</span>
            </button>
          ))}
        </div>

        <button
          onClick={openPayModal}
          className="w-full mt-5 rounded-2xl py-3.5 bg-[#3FFF6B] text-[#0B0F0D] font-semibold text-[15px] flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <Sparkles size={17} /> متابعة الدفع — ${tier.price.toFixed(2)}
        </button>

        {toast && (
          <div className="mt-3 rounded-xl bg-[#3FFF6B]/10 border border-[#3FFF6B]/30 px-3.5 py-2.5 text-[12.5px] text-[#3FFF6B] text-center font-mono">
            {toast}
          </div>
        )}
      </div>

      {showPay && (
        <BinancePayModal
          amount={tier.price}
          payerBinanceId={payerBinanceId}
          setPayerBinanceId={setPayerBinanceId}
          submitting={submitting}
          submitError={submitError}
          onClose={() => setShowPay(false)}
          onConfirm={confirmPaid}
        />
      )}

      <div className="mt-7 px-5">
        <h3 className="text-[14px] font-semibold text-white mb-3">حملاتي النشطة</h3>
        <div className="flex flex-col gap-2.5">
          {myCampaigns.map((c) => {
            const pct = Math.round(((c.visitsTotal - c.visitsLeft) / c.visitsTotal) * 100);
            return (
              <div key={c.id} className="rounded-xl bg-[#131A16] border border-white/10 p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Megaphone size={13} className="text-[#00D9C0] shrink-0" />
                    <span className="text-[13px] text-white truncate">{c.title}</span>
                  </div>
                  {c.banner && <Pill tone="teal">بانر</Pill>}
                  {c.status === "pending" && <Pill tone="default">قيد المراجعة</Pill>}
                </div>
                <div className="h-1.5 rounded-full bg-white/5 overflow-hidden mb-1.5">
                  <div className="h-full bg-gradient-to-r from-[#00D9C0] to-[#3FFF6B] rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between text-[10.5px] text-[#7C9186] font-mono">
                  <span>{fmt(c.visitsTotal - c.visitsLeft)} / {fmt(c.visitsTotal)} زيارة</span>
                  <span>{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function BinancePayModal({ amount, payerBinanceId, setPayerBinanceId, submitting, submitError, onClose, onConfirm }) {
  const [copied, setCopied] = useState(false);
  const copyId = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#131A16] border-t border-white/10 rounded-t-3xl p-5 pb-8"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[16px] font-bold text-white">الدفع عبر Binance</h3>
          <button onClick={onClose} className="text-[#7C9186]"><X size={20} /></button>
        </div>

        <div className="rounded-2xl bg-black/30 border border-white/10 p-4 text-center">
          <p className="text-[12px] text-[#7C9186] font-mono mb-1">المبلغ المطلوب</p>
          <p className="text-[30px] font-mono font-bold text-[#3FFF6B]">${amount.toFixed(2)}</p>
        </div>

        <p className="text-[12px] text-[#7C9186] font-mono mt-4 mb-2">حوّل المبلغ إلى Binance ID التالي</p>
        <div className="flex items-center gap-2 bg-black/30 rounded-xl px-3.5 py-3 border border-white/5">
          <CreditCard size={16} className="text-[#3FFF6B] shrink-0" />
          <span className="text-[16px] text-white font-mono tracking-wider flex-1" dir="ltr">{APP_BINANCE_ID}</span>
          <button onClick={copyId} className="shrink-0 text-[#3FFF6B]">
            {copied ? <Check size={17} /> : <Copy size={17} />}
          </button>
        </div>

        <p className="text-[12px] text-[#7C9186] font-mono mt-4 mb-2">Binance ID الذي دفعت منه (للمطابقة)</p>
        <div className="flex items-center gap-2 bg-black/30 rounded-xl px-3.5 py-2.5 border border-white/5">
          <input
            value={payerBinanceId}
            onChange={(e) => setPayerBinanceId(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="رقم Binance ID الخاص بك"
            dir="ltr"
            inputMode="numeric"
            className="bg-transparent outline-none text-[14px] text-white flex-1 placeholder:text-[#4A5C52] font-mono"
          />
        </div>

        <div className="mt-4 rounded-xl bg-[#00D9C0]/5 border border-[#00D9C0]/20 p-3.5 flex gap-2.5">
          <AlertCircle size={15} className="text-[#00D9C0] shrink-0 mt-0.5" />
          <p className="text-[11.5px] text-[#9FB3AA] leading-relaxed">
            بعد التحويل، اضغط "تم الدفع" لإرسال الحملة للمراجعة. سيتم تفعيلها فور تأكيد استلام المبلغ على معرّف بينانس أعلاه.
          </p>
        </div>

        {submitError && <p className="text-[11px] text-red-400 mt-3">{submitError}</p>}

        <button
          onClick={onConfirm}
          disabled={submitting}
          className="w-full mt-5 rounded-xl py-3.5 bg-[#3FFF6B] text-[#0B0F0D] font-semibold text-[14px] flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Check size={17} /> {submitting ? "جاري الإرسال..." : "تم الدفع — إرسال للمراجعة"}
        </button>
      </div>
    </div>
  );
}


function WalletScreen({ balance, savedId, setSavedId, user }) {
  const [showBoost, setShowBoost] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [userBinanceId, setUserBinanceId] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const usdRate = 0.00025; // display-only mock rate
  const usdValue = (balance * usdRate).toFixed(2);

  const saveId = async () => {
    if (userBinanceId.trim().length < 5 || !user) return;
    setSaving(true);
    setSaveError("");
    try {
      const { saveBinanceId } = await import("./services/walletService");
      await saveBinanceId(user.uid, userBinanceId.trim());
      setSavedId(userBinanceId.trim());
    } catch (e) {
      setSaveError(e.message || "فشل حفظ المعرّف");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pb-24">
      <ScreenHeader title="المحفظة" subtitle="أرباحك ونشاط الدفع" />

      <div className="mx-5 rounded-3xl p-5 border border-white/10 bg-[#131A16]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PepeMark size={20} />
            <span className="text-[13px] text-[#7C9186] font-mono">الرصيد الكلي</span>
          </div>
          <Pill tone={savedId ? "green" : "default"}>{savedId ? "Binance ID مضاف" : "لم يُضف بعد"}</Pill>
        </div>
        <p className="text-[34px] font-mono font-bold text-white mt-2 tabular-nums">{fmt(balance)} <span className="text-[16px] text-[#3FFF6B]">PEPE</span></p>
        <p className="text-[12px] text-[#7C9186] font-mono mt-0.5">≈ ${usdValue} USD</p>

        <div className="mt-4 flex gap-2">
          <button
            disabled={balance < CASHOUT_THRESHOLD}
            onClick={() => setShowWithdraw(true)}
            className={`flex-1 rounded-xl py-3 font-semibold text-[14px] flex items-center justify-center gap-1.5
              ${balance >= CASHOUT_THRESHOLD ? "bg-[#3FFF6B] text-[#0B0F0D]" : "bg-white/5 text-[#5A6E64]"}`}
          >
            <ArrowUpRight size={15} /> سحب
          </button>
          <button
            onClick={() => setShowBoost(true)}
            className="flex-1 rounded-xl py-3 font-semibold text-[14px] border border-[#00D9C0]/30 text-[#00D9C0] bg-[#00D9C0]/5 flex items-center justify-center gap-1.5"
          >
            <Repeat size={15} /> تحويل لزيارات
          </button>
        </div>
        {balance < CASHOUT_THRESHOLD && (
          <p className="text-[11px] text-[#7C9186] font-mono mt-2 text-center">
            السحب يُفعّل عند بلوغ {fmt(CASHOUT_THRESHOLD)} PEPE
          </p>
        )}
      </div>

      {/* Binance ID card */}
      <div className="mx-5 mt-4 rounded-2xl p-4 bg-[#131A16] border border-white/10">
        <div className="flex items-center gap-2 mb-2">
          <CreditCard size={15} className="text-[#3FFF6B]" />
          <span className="text-[13px] font-semibold text-white">معرّف Binance ID الخاص بك</span>
        </div>
        {savedId ? (
          <div className="flex items-center justify-between bg-black/30 rounded-xl px-3.5 py-3 border border-white/5">
            <span className="text-[15px] text-white font-mono tracking-wider" dir="ltr">{savedId}</span>
            <button onClick={() => setSavedId("")} className="text-[11px] text-[#00D9C0] font-mono">تعديل</button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 bg-black/30 rounded-xl px-3.5 py-2.5 border border-white/5">
              <input
                value={userBinanceId}
                onChange={(e) => setUserBinanceId(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="أدخل رقم Binance ID الخاص بك"
                dir="ltr"
                inputMode="numeric"
                className="bg-transparent outline-none text-[14px] text-white flex-1 placeholder:text-[#4A5C52] font-mono"
              />
            </div>
            <button
              onClick={saveId}
              disabled={userBinanceId.trim().length < 5 || saving}
              className={`w-full mt-3 rounded-xl py-2.5 text-[13px] font-semibold ${userBinanceId.trim().length >= 5 && !saving ? "bg-[#3FFF6B] text-[#0B0F0D]" : "bg-white/5 text-[#5A6E64]"}`}
            >
              {saving ? "جاري الحفظ..." : "حفظ المعرّف"}
            </button>
            {saveError && <p className="text-[11px] text-red-400 mt-2">{saveError}</p>}
          </>
        )}
        <p className="text-[11px] text-[#7C9186] mt-2.5 leading-relaxed">
          سيتم تحويل أرباحك عند السحب مباشرة إلى هذا المعرّف عبر Binance Pay. تأكد من صحته قبل الحفظ.
        </p>
      </div>

      {/* explainer of the "half credit" boost rule */}
      <div className="mx-5 mt-4 rounded-2xl border border-[#00D9C0]/20 bg-[#00D9C0]/5 p-4">
        <div className="flex items-center gap-2 mb-1.5">
          <TrendingUp size={15} className="text-[#00D9C0]" />
          <span className="text-[13px] font-semibold text-white">تحويل الرصيد لزيارات</span>
        </div>
        <p className="text-[11.5px] text-[#9FB3AA] leading-relaxed">
          بدل السحب، يمكنك استخدام رصيد PEPE لجلب زيارات إلى Smart Link الخاص بك. سعر الزيارة هنا نصف قيمة الكريديت العادي — يعني رصيدك يذهب لك ضعف المسافة.
        </p>
      </div>

      <div className="mt-6 px-5">
        <h3 className="text-[14px] font-semibold text-white mb-3">سجل المعاملات</h3>
        <div className="flex flex-col gap-2">
          {seedActivity.map((t) => <ActivityRow key={t.id} tx={t} />)}
        </div>
      </div>

      {showBoost && <BoostModal balance={balance} onClose={() => setShowBoost(false)} />}
      {showWithdraw && (
        <WithdrawModal
          balance={balance}
          savedId={savedId}
          user={user}
          onClose={() => setShowWithdraw(false)}
        />
      )}
    </div>
  );
}

function WithdrawModal({ balance, savedId, user, onClose }) {
  const [done, setDone] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");
  const usdValue = (balance * 0.00025).toFixed(2);

  const confirmWithdraw = async () => {
    if (!user) return;
    setProcessing(true);
    setWithdrawError("");
    try {
      const { requestWithdrawal } = await import("./services/walletService");
      await requestWithdrawal({
        uid: user.uid,
        name: user.displayName || user.email || "مستخدم",
        referralId: user.uid.slice(0, 6),
        binanceId: savedId,
        amount: balance,
      });
      setDone(true);
    } catch (e) {
      setWithdrawError(e.message || "فشل تنفيذ طلب السحب");
    } finally {
      setProcessing(false);
    }
  };

  if (!savedId) {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
        <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#131A16] border-t border-white/10 rounded-t-3xl p-5 pb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[16px] font-bold text-white">أضف Binance ID أولاً</h3>
            <button onClick={onClose} className="text-[#7C9186]"><X size={20} /></button>
          </div>
          <p className="text-[12.5px] text-[#9FB3AA] leading-relaxed">
            لا يمكن السحب قبل إضافة معرّف Binance ID الخاص بك في الأعلى. أدخله واحفظه ثم عاود المحاولة.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#131A16] border-t border-white/10 rounded-t-3xl p-5 pb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[16px] font-bold text-white">سحب الأرباح</h3>
          <button onClick={onClose} className="text-[#7C9186]"><X size={20} /></button>
        </div>

        {!done ? (
          <>
            <div className="rounded-2xl bg-black/30 border border-white/10 p-4 text-center">
              <p className="text-[12px] text-[#7C9186] font-mono mb-1">سيتم سحب</p>
              <p className="text-[28px] font-mono font-bold text-[#3FFF6B]">{fmt(balance)} PEPE</p>
              <p className="text-[12px] text-[#7C9186] font-mono mt-1">≈ ${usdValue} USD</p>
            </div>
            <div className="mt-4 flex items-center justify-between bg-black/30 rounded-xl px-3.5 py-3 border border-white/5">
              <span className="text-[12px] text-[#7C9186] font-mono">إلى Binance ID</span>
              <span className="text-[14px] text-white font-mono" dir="ltr">{savedId}</span>
            </div>
            <div className="mt-3 rounded-xl bg-[#00D9C0]/5 border border-[#00D9C0]/20 p-3 flex gap-2">
              <AlertCircle size={14} className="text-[#00D9C0] shrink-0 mt-0.5" />
              <p className="text-[11px] text-[#9FB3AA] leading-relaxed">
                السحب يُعالج يدوياً من فريق التطبيق، وقد يستغرق حتى 24-48 ساعة حسب حجم الطلبات.
              </p>
            </div>
            {withdrawError && <p className="text-[11px] text-red-400 mb-2">{withdrawError}</p>}
            <button
              onClick={confirmWithdraw}
              disabled={processing}
              className="w-full mt-4 rounded-xl py-3.5 bg-[#3FFF6B] text-[#0B0F0D] font-semibold text-[14px] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <ArrowUpRight size={17} /> {processing ? "جاري التنفيذ..." : "تأكيد السحب"}
            </button>
          </>
        ) : (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-full bg-[#00D9C0]/10 flex items-center justify-center mx-auto mb-3">
              <Clock size={26} className="text-[#00D9C0]" />
            </div>
            <p className="text-[15px] font-semibold text-white">السحب قيد الانتظار</p>
            <p className="text-[12px] text-[#7C9186] mt-1.5 leading-relaxed px-4">
              سيصلك المبلغ على Binance ID <span dir="ltr">{savedId}</span> بعد مراجعة وتحويل يدوي من فريق التطبيق.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function BoostModal({ balance, onClose }) {
  const [amount, setAmount] = useState(200);
  const visitsGained = Math.floor((amount / 2) / (CREDIT_PER_SURF)); // half credit rule → visits
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#131A16] border-t border-white/10 rounded-t-3xl p-5 pb-8"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[16px] font-bold text-white">تحويل إلى زيارات</h3>
          <button onClick={onClose} className="text-[#7C9186]"><X size={20} /></button>
        </div>
        <p className="text-[12px] text-[#7C9186] mb-3 font-mono">الرصيد المتاح: {fmt(balance)} PEPE</p>
        <input
          type="range"
          min={10}
          max={balance}
          value={Math.min(amount, balance)}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="w-full accent-[#3FFF6B]"
        />
        <div className="flex justify-between items-center mt-3">
          <span className="text-[24px] font-mono font-bold text-white">{fmt(amount)} <span className="text-[13px] text-[#3FFF6B]">PEPE</span></span>
          <Pill tone="teal">≈ {fmt(visitsGained)} زيارة</Pill>
        </div>
        <p className="text-[11px] text-[#7C9186] mt-2 leading-relaxed">
          بسعر نصف الكريديت ({CREDIT_PER_SURF / 2} PEPE للزيارة الواحدة).
        </p>
        <button className="w-full mt-5 rounded-xl py-3.5 bg-[#3FFF6B] text-[#0B0F0D] font-semibold text-[14px]">
          تأكيد التحويل
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  PROFILE                                                             */
/* ------------------------------------------------------------------ */

function ProfileScreen({ savedId }) {
  return (
    <div className="pb-24">
      <ScreenHeader title="حسابي" />
      <div className="mx-5 flex items-center gap-3 rounded-2xl bg-[#131A16] border border-white/10 p-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#3FFF6B] to-[#00D9C0] flex items-center justify-center text-2xl">🐸</div>
        <div>
          <p className="text-[15px] font-semibold text-white">Publisher #4821</p>
          <p className="text-[12px] text-[#7C9186] font-mono">عضو منذ يونيو 2026</p>
        </div>
      </div>

      <div className="mx-5 mt-4 rounded-2xl bg-[#131A16] border border-white/10 divide-y divide-white/5 overflow-hidden">
        <RowItem icon={CreditCard} label="Binance ID" value={savedId || "غير مضاف"} />
        <RowItem icon={Shield} label="التحقق الأمني" value="مفعّل" />
        <RowItem icon={Megaphone} label="حملاتي" value="2 نشطة" />
        <RowItem icon={Zap} label="إجمالي الزيارات المكتسبة" value="1,284" />
      </div>

      <div className="mx-5 mt-5 rounded-2xl border border-[#FF4D6D]/20 bg-[#FF4D6D]/5 p-4">
        <p className="text-[12px] text-[#B98F96] leading-relaxed">
          هذا نموذج أولي (Prototype) للواجهة فقط. تحويلات Binance Pay الفعلية (الدفع والسحب) تتطلب تطويراً خلفياً (Backend) وربطاً حقيقياً بواجهة Binance API.
        </p>
      </div>
    </div>
  );
}

function RowItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between px-4 py-3.5">
      <div className="flex items-center gap-2.5">
        <Icon size={15} className="text-[#7C9186]" />
        <span className="text-[13px] text-white">{label}</span>
      </div>
      <span className="text-[12.5px] text-[#7C9186] font-mono">{value}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  APP SHELL                                                          */
/* ------------------------------------------------------------------ */

const TABS = [
  { key: "home", label: "الرئيسية", icon: Home },
  { key: "surf", label: "تصفح", icon: Zap },
  { key: "ads", label: "إعلانات", icon: Megaphone },
  { key: "wallet", label: "المحفظة", icon: Wallet },
  { key: "profile", label: "حسابي", icon: User },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [idToken, setIdToken] = useState(null);
  const [checkingTelegram, setCheckingTelegram] = useState(true);
  const [tab, setTab] = useState("home");
  const [balance, setBalance] = useState(0);
  const [savedId, setSavedId] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedReferral, setCopiedReferral] = useState(false);

  useEffect(() => {
    if (user && typeof user.balance === "number") {
      setBalance(user.balance);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setIdToken(null);
      return;
    }
    if (auth.currentUser) {
      auth.currentUser.getIdToken().then(setIdToken).catch((e) => {
        console.error("فشل جلب idToken:", e);
      });
    }
  }, [user]);

  useEffect(() => {
    if (isTelegramWebApp()) {
      loginWithTelegram()
        .then((profile) => {
          setUser(profile);
          setIdToken(profile.idToken);
        })
        .catch((e) => {
          console.error("فشل تسجيل الدخول عبر تلغرام:", e);
        })
        .finally(() => setCheckingTelegram(false));
    } else {
      setCheckingTelegram(false);
    }
  }, []);

  if (checkingTelegram) {
    return (
      <div className="min-h-screen bg-[#0B0F0D] flex items-center justify-center">
        <p className="text-[#7C9186] text-sm font-mono">جارٍ التحميل...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onLoggedIn={({ profile }) => setUser(profile)} />;
  }
  const smartLink = "atomicads.app/s/pepe-4821x";
  const referralLink = "atomicads.app/r/4821";
  const referralCount = 7;

  const copyReferral = () => {
    setCopiedReferral(true);
    setTimeout(() => setCopiedReferral(false), 1500);
  };

  const copyLink = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#0B0F0D]" style={{ fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        * { font-family: 'Inter', sans-serif; }
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        body { -webkit-tap-highlight-color: transparent; }
      `}</style>

      <div className="max-w-md mx-auto min-h-screen relative bg-[#0B0F0D]">
        {/* status-bar-esque top strip for mobile feel */}
        <div className="flex items-center justify-between px-5 pt-3 pb-1">
          <div className="flex items-center gap-1.5">
            <PepeMark size={20} />
            <span className="text-[14px] font-bold text-white tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              AtomicAds <span className="text-[#3FFF6B]">PEPE</span>
            </span>
          </div>
          <Pill tone="green">Traffic Exchange</Pill>
        </div>

        {tab === "home" && (
          <HomeScreen
            balance={balance}
            smartLink={smartLink}
            onCopyLink={copyLink}
            copied={copied}
            goSurf={() => setTab("surf")}
            goAds={() => setTab("ads")}
            referralLink={referralLink}
            onCopyReferral={copyReferral}
            copiedReferral={copiedReferral}
            referralCount={referralCount}
          />
        )}
        {tab === "surf" && <SurfScreen balance={balance} setBalance={setBalance} userUid={user?.uid} idToken={idToken} />}
        {tab === "ads" && <AdsScreen balance={balance} setBalance={setBalance} user={user} />}
        {tab === "wallet" && <WalletScreen balance={balance} savedId={savedId} setSavedId={setSavedId} user={user} />}
        {tab === "profile" && <ProfileScreen savedId={savedId} />}

        {/* bottom nav */}
        <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto">
          <div className="bg-[#0F1512]/95 backdrop-blur border-t border-white/10 px-2 pt-2 pb-3 flex justify-around">
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className="flex flex-col items-center gap-1 px-3 py-1 relative"
                >
                  <Icon size={20} className={active ? "text-[#3FFF6B]" : "text-[#5A6E64]"} strokeWidth={active ? 2.4 : 2} />
                  <span className={`text-[10px] font-medium ${active ? "text-[#3FFF6B]" : "text-[#5A6E64]"}`}>{label}</span>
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
