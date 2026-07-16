import { useState } from "react";
import {
  startRegistration,
  completeRegistration,
  verifyRegistrationCode,
  login,
} from "./services/authService";

export default function Auth({ onAuthSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "register" | "verify"
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // بيانات مشتركة
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("publisher"); // publisher | advertiser
  const [referredByCode, setReferredByCode] = useState("");
  const [code, setCode] = useState("");

  // مؤقتاً بعد إنشاء الحساب، قبل تأكيد الكود
  const [pendingUid, setPendingUid] = useState(null);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { profile } = await login({ email, password });
      onAuthSuccess(profile);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleStartRegister(e) {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }
    setLoading(true);
    try {
      const user = await startRegistration({ email, password });
      setPendingUid(user.uid);
      setMode("verify");
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await verifyRegistrationCode(email, code);
      if (!result.success) {
        setError(result.reason);
        setLoading(false);
        return;
      }
      const profile = await completeRegistration({
        uid: pendingUid,
        email,
        name,
        role,
        referredByCode: referredByCode || null,
      });
      onAuthSuccess(profile);
    } catch (err) {
      setError(err.message || "حدث خطأ، حاول مرة أخرى");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-bold text-yellow-400 text-center mb-2">
          AtomicAds PEPE
        </h1>
        <p className="text-gray-400 text-center mb-8">
          {mode === "login" && "سجّل دخولك للمتابعة"}
          {mode === "register" && "أنشئ حسابك الجديد"}
          {mode === "verify" && "تحقق من بريدك الإلكتروني"}
        </p>

        {error && (
          <div className="bg-red-950 border border-red-700 text-red-300 text-sm rounded-lg px-4 py-3 mb-4">
            {error}
          </div>
        )}

        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <Input label="البريد الإلكتروني" type="email" value={email} onChange={setEmail} required />
            <Input label="كلمة المرور" type="password" value={password} onChange={setPassword} required />
            <SubmitButton loading={loading}>تسجيل الدخول</SubmitButton>
            <SwitchMode
              text="ليس لديك حساب؟"
              action="أنشئ حساباً"
              onClick={() => { setMode("register"); setError(""); }}
            />
          </form>
        )}

        {mode === "register" && (
          <form onSubmit={handleStartRegister} className="space-y-4">
            <Input label="الاسم" value={name} onChange={setName} required />
            <Input label="البريد الإلكتروني" type="email" value={email} onChange={setEmail} required />
            <Input label="كلمة المرور" type="password" value={password} onChange={setPassword} required />

            <div>
              <label className="block text-sm text-gray-400 mb-1">نوع الحساب</label>
              <div className="grid grid-cols-2 gap-2">
                <RoleButton active={role === "publisher"} onClick={() => setRole("publisher")}>
                  ناشر
                </RoleButton>
                <RoleButton active={role === "advertiser"} onClick={() => setRole("advertiser")}>
                  معلن
                </RoleButton>
              </div>
            </div>

            <Input
              label="رمز الإحالة (اختياري)"
              value={referredByCode}
              onChange={setReferredByCode}
            />

            <SubmitButton loading={loading}>إنشاء الحساب</SubmitButton>
            <SwitchMode
              text="لديك حساب بالفعل؟"
              action="سجّل الدخول"
              onClick={() => { setMode("login"); setError(""); }}
            />
          </form>
        )}

        {mode === "verify" && (
          <form onSubmit={handleVerify} className="space-y-4">
            <p className="text-sm text-gray-400 text-center">
              أرسلنا كود تحقق مكوّن من 6 أرقام إلى <span className="text-white">{email}</span>
            </p>
            <Input
              label="كود التحقق"
              value={code}
              onChange={setCode}
              required
              maxLength={6}
              className="text-center tracking-[0.5em] text-xl"
            />
            <SubmitButton loading={loading}>تأكيد</SubmitButton>
          </form>
        )}
      </div>
    </div>
  );
}

function Input({ label, type = "text", value, onChange, required, maxLength, className = "" }) {
  return (
    <div>
      <label className="block text-sm text-gray-400 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        maxLength={maxLength}
        className={`w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-yellow-500 ${className}`}
      />
    </div>
  );
}

function SubmitButton({ children, loading }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-gray-950 font-bold rounded-lg py-2.5 transition"
    >
      {loading ? "جاري التحميل..." : children}
    </button>
  );
}

function SwitchMode({ text, action, onClick }) {
  return (
    <p className="text-center text-sm text-gray-400 mt-4">
      {text}{" "}
      <button type="button" onClick={onClick} className="text-yellow-400 hover:underline">
        {action}
      </button>
    </p>
  );
}

function RoleButton({ children, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`py-2 rounded-lg border text-sm font-medium transition ${
        active
          ? "bg-yellow-500 border-yellow-500 text-gray-950"
          : "bg-gray-900 border-gray-700 text-gray-300"
      }`}
    >
      {children}
    </button>
  );
}

function mapAuthError(err) {
  const code = err?.code || "";
  if (code.includes("email-already-in-use")) return "هذا البريد مستخدم بالفعل";
  if (code.includes("invalid-email")) return "بريد إلكتروني غير صالح";
  if (code.includes("wrong-password") || code.includes("invalid-credential")) return "بيانات الدخول غير صحيحة";
  if (code.includes("user-not-found")) return "لا يوجد حساب بهذا البريد";
  if (code.includes("weak-password")) return "كلمة المرور ضعيفة جداً";
  return err.message || "حدث خطأ، حاول مرة أخرى";
}
