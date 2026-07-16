import { useState } from "react";
import { Radio, Megaphone, Eye, EyeOff, ArrowRight } from "lucide-react";
import {
  startRegistration,
  completeRegistration,
  verifyRegistrationCode,
  login,
} from "../services/authService";
import { sendVerificationCode } from "../services/emailVerification";

/* ------------------------------------------------------------------ */
/*  SHARED UI BITS                                                     */
/* ------------------------------------------------------------------ */

function Field({ label, ...props }) {
  return (
    <div className="mb-3">
      <label className="text-[12px] text-[#7C9186] font-mono block mb-1.5">{label}</label>
      <input
        {...props}
        className="w-full bg-black/30 border border-white/10 rounded-xl px-3.5 py-2.5 text-[13px] text-white outline-none focus:border-[#3FFF6B]/50 font-mono placeholder:text-[#4A5C52]"
      />
    </div>
  );
}

function PrimaryButton({ children, loading, ...props }) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className="w-full mt-2 rounded-xl py-3 bg-[#3FFF6B] text-[#0B0F0D] font-semibold text-[14px] disabled:opacity-50 flex items-center justify-center gap-2"
    >
      {loading ? "جارٍ التنفيذ..." : children}
    </button>
  );
}

function ErrorText({ children }) {
  if (!children) return null;
  return <p className="text-[11.5px] text-[#FF4D6D] mt-2 text-center">{children}</p>;
}

function Logo() {
  return (
    <div className="flex flex-col items-center mb-8">
      <div className="w-14 h-14 rounded-2xl bg-[#3FFF6B] flex items-center justify-center text-3xl mb-3">
        🐸
      </div>
      <h1
        className="text-[20px] font-bold text-white"
        style={{ fontFamily: "'Space Grotesk', sans-serif" }}
      >
        AtomicAds <span className="text-[#3FFF6B]">PEPE</span>
      </h1>
    </div>
  );
}

function Shell({ children }) {
  return (
    <div
      className="min-h-screen bg-[#0B0F0D] flex items-center justify-center px-5"
      dir="rtl"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        body { -webkit-tap-highlight-color: transparent; }
      `}</style>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  ROLE PICKER (publisher / advertiser)                               */
/* ------------------------------------------------------------------ */

function RolePicker({ role, setRole }) {
  const options = [
    { key: "publisher", label: "ناشر", desc: "أربح PEPE من نشر الإعلانات", icon: Radio },
    { key: "advertiser", label: "معلن", desc: "أعلن عن مشروعك للجمهور", icon: Megaphone },
  ];

  return (
    <div className="mb-4">
      <label className="text-[12px] text-[#7C9186] font-mono block mb-1.5">نوع الحساب</label>
      <div className="flex gap-2.5">
        {options.map(({ key, label, desc, icon: Icon }) => {
          const active = role === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setRole(key)}
              className={`flex-1 rounded-xl border p-3 text-right transition
                ${active ? "bg-[#3FFF6B]/10 border-[#3FFF6B]/50" : "bg-black/30 border-white/10"}`}
            >
              <Icon size={18} className={active ? "text-[#3FFF6B]" : "text-[#7C9186]"} />
              <p className={`text-[13px] font-semibold mt-2 ${active ? "text-[#3FFF6B]" : "text-white"}`}>
                {label}
              </p>
              <p className="text-[10.5px] text-[#7C9186] mt-0.5 leading-relaxed">{desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  LOGIN VIEW                                                         */
/* ------------------------------------------------------------------ */

function LoginView({ onSwitch, onLoggedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError("");
    if (!email || !password) {
      setError("من فضلك أدخل الإيميل وكلمة المرور");
      return;
    }
    setLoading(true);
    try {
      const { authUser, profile } = await login({ email, password });
      onLoggedIn({ authUser, profile });
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Logo />
      <div className="rounded-2xl bg-[#131A16] border border-white/10 p-5">
        <Field
          label="البريد الإلكتروني"
          type="email"
          dir="ltr"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div className="relative">
          <Field
            label="كلمة المرور"
            type={showPass ? "text" : "password"}
            dir="ltr"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            className="absolute left-3 top-[34px] text-[#7C9186]"
          >
            {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <ErrorText>{error}</ErrorText>

        <PrimaryButton onClick={submit} loading={loading}>
          تسجيل الدخول
        </PrimaryButton>
      </div>

      <p className="text-[12.5px] text-[#7C9186] text-center mt-5">
        مالكش حساب؟{" "}
        <button onClick={onSwitch} className="text-[#3FFF6B] font-semibold">
          سجّل الآن
        </button>
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  REGISTER VIEW (step 1: بيانات، step 2: كود التحقق)                 */
/* ------------------------------------------------------------------ */

function RegisterView({ onSwitch, onLoggedIn }) {
  const [step, setStep] = useState("form"); // "form" | "verify"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("publisher");
  const [referredByCode, setReferredByCode] = useState("");
  const [code, setCode] = useState("");
  const [pendingUid, setPendingUid] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const submitForm = async () => {
    setError("");
    if (!name.trim()) return setError("من فضلك أدخل اسمك");
    if (!email) return setError("من فضلك أدخل بريدك الإلكتروني");
    if (password.length < 6) return setError("كلمة المرور يجب ألا تقل عن 6 أحرف");

    setLoading(true);
    try {
      const user = await startRegistration({ email, password });
      setPendingUid(user.uid);
      setStep("verify");
      startCooldown();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const startCooldown = () => {
    setResendCooldown(60);
    const timer = setInterval(() => {
      setResendCooldown((s) => {
        if (s <= 1) {
          clearInterval(timer);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const resendCode = async () => {
    if (resendCooldown > 0) return;
    setError("");
    try {
      await sendVerificationCode(email);
      startCooldown();
    } catch {
      setError("فشل إعادة إرسال الكود، حاول مرة أخرى");
    }
  };

  const submitCode = async () => {
    setError("");
    if (code.trim().length !== 6) {
      setError("أدخل الكود المكوّن من 6 أرقام");
      return;
    }
    setLoading(true);
    try {
      const result = await verifyRegistrationCode(email, code.trim());
      if (!result.success) {
        setError(result.reason || "الكود غير صحيح");
        return;
      }
      const profile = await completeRegistration({
        uid: pendingUid,
        email,
        name: name.trim(),
        role,
        referredByCode: referredByCode.trim() || null,
      });
      onLoggedIn({ profile });
    } catch (err) {
      setError(err.message || "حدث خطأ أثناء التحقق");
    } finally {
      setLoading(false);
    }
  };

  if (step === "verify") {
    return (
      <>
        <Logo />
        <div className="rounded-2xl bg-[#131A16] border border-white/10 p-5">
          <button
            onClick={() => setStep("form")}
            className="flex items-center gap-1 text-[#7C9186] text-[12px] mb-3"
          >
            <ArrowRight size={14} /> رجوع
          </button>
          <p className="text-[13px] text-white mb-1">تحقق من بريدك الإلكتروني</p>
          <p className="text-[11.5px] text-[#7C9186] mb-4 leading-relaxed">
            أرسلنا كود تحقق مكوّن من 6 أرقام إلى{" "}
            <span className="text-white font-mono" dir="ltr">{email}</span>
          </p>

          <Field
            label="كود التحقق"
            inputMode="numeric"
            dir="ltr"
            placeholder="000000"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ""))}
          />

          <ErrorText>{error}</ErrorText>

          <PrimaryButton onClick={submitCode} loading={loading}>
            تأكيد وإنشاء الحساب
          </PrimaryButton>

          <button
            onClick={resendCode}
            disabled={resendCooldown > 0}
            className="w-full mt-3 text-[12px] text-[#7C9186] disabled:opacity-40"
          >
            {resendCooldown > 0 ? `إعادة الإرسال بعد ${resendCooldown} ثانية` : "إعادة إرسال الكود"}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <Logo />
      <div className="rounded-2xl bg-[#131A16] border border-white/10 p-5">
        <Field
          label="الاسم"
          placeholder="اسمك الكامل"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Field
          label="البريد الإلكتروني"
          type="email"
          dir="ltr"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="كلمة المرور"
          type="password"
          dir="ltr"
          placeholder="6 أحرف على الأقل"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <RolePicker role={role} setRole={setRole} />

        <Field
          label="كود الإحالة (اختياري)"
          dir="ltr"
          placeholder="مثال: 4821"
          inputMode="numeric"
          value={referredByCode}
          onChange={(e) => setReferredByCode(e.target.value.replace(/[^0-9]/g, ""))}
        />

        <ErrorText>{error}</ErrorText>

        <PrimaryButton onClick={submitForm} loading={loading}>
          إنشاء حساب
        </PrimaryButton>
      </div>

      <p className="text-[12.5px] text-[#7C9186] text-center mt-5">
        عندك حساب بالفعل؟{" "}
        <button onClick={onSwitch} className="text-[#3FFF6B] font-semibold">
          سجّل الدخول
        </button>
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  ERROR MAPPING (Firebase → عربي)                                    */
/* ------------------------------------------------------------------ */

function mapAuthError(err) {
  const code = err?.code || "";
  const map = {
    "auth/email-already-in-use": "هذا البريد الإلكتروني مستخدم بالفعل",
    "auth/invalid-email": "البريد الإلكتروني غير صالح",
    "auth/weak-password": "كلمة المرور ضعيفة جدًا",
    "auth/user-not-found": "لا يوجد حساب بهذا البريد الإلكتروني",
    "auth/wrong-password": "كلمة المرور غير صحيحة",
    "auth/invalid-credential": "بيانات الدخول غير صحيحة",
    "auth/too-many-requests": "محاولات كثيرة جدًا، حاول لاحقًا",
  };
  return map[code] || err?.message || "حدث خطأ، حاول مرة أخرى";
}

/* ------------------------------------------------------------------ */
/*  MAIN EXPORT                                                        */
/* ------------------------------------------------------------------ */

export default function AuthScreen({ onLoggedIn }) {
  const [mode, setMode] = useState("login"); // "login" | "register"

  return (
    <Shell>
      {mode === "login" ? (
        <LoginView onSwitch={() => setMode("register")} onLoggedIn={onLoggedIn} />
      ) : (
        <RegisterView onSwitch={() => setMode("login")} onLoggedIn={onLoggedIn} />
      )}
    </Shell>
  );
}
