// ------------------------------------------------------------------
// تسجيل دخول تلقائي عبر Telegram WebApp
// كل مستخدم تلغرام ياخذ حساب Firebase Auth حقيقي (بريد مبني من Telegram ID)
// باش يبقى متوافق مع Firestore rules (request.auth.uid == uid)
// ------------------------------------------------------------------
import { restSignUp, restSignIn, restGetDoc, restSetDoc } from "./restHelpers";

function generateReferralId() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export function isTelegramWebApp() {
  return typeof window !== "undefined" &&
    !!window.Telegram &&
    !!window.Telegram.WebApp &&
    !!window.Telegram.WebApp.initDataUnsafe?.user;
}

export function getTelegramUser() {
  if (!isTelegramWebApp()) return null;
  const tg = window.Telegram.WebApp;
  tg.ready();
  tg.expand();
  return tg.initDataUnsafe.user;
}

function telegramCredentials(tgId) {
  const email = `tg${tgId}@telegram.atomicads-pepe.local`;
  const password = `tg_${tgId}_pepeAuth`;
  return { email, password };
}

export async function loginWithTelegram(defaultRole = "publisher") {
  const tgUser = getTelegramUser();
  if (!tgUser) throw new Error("هذا الموقع غير مفتوح داخل تلغرام");

  const { email, password } = telegramCredentials(tgUser.id);

  let authResult;
  try {
    authResult = await restSignIn(email, password);
  } catch (e) {
    authResult = await restSignUp(email, password);
  }

  const uid = authResult.localId;
  const idToken = authResult.idToken;

  let profile = await restGetDoc(`users/${uid}`, idToken);

  if (!profile) {
    const name = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(" ") || tgUser.username || "مستخدم تلغرام";
    profile = {
      uid,
      telegramId: tgUser.id,
      telegramUsername: tgUser.username || "",
      email,
      name,
      role: defaultRole,
      referralId: generateReferralId(),
      referredBy: null,
      binanceId: "",
      balance: 0,
      visitsCompleted: 0,
      surfVisitsCompleted: 0,
      referralsCount: 0,
      status: "active",
    };
    await restSetDoc(`users/${uid}`, profile, idToken);
  }

  return { ...profile, uid, idToken };
}
