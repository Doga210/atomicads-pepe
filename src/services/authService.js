// ------------------------------------------------------------------
// إدارة تسجيل الدخول/الاشتراك عبر REST API مباشرة
// ------------------------------------------------------------------
import { restSignUp, restSignIn, restGetDoc, restSetDoc } from "./restHelpers";
import { sendVerificationCode, verifyCode } from "./emailVerification";

const REFERRAL_BONUS = 2;

function generateReferralId() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export async function startRegistration({ email, password }) {
  const result = await restSignUp(email, password);
  await sendVerificationCode(email);
  return { uid: result.localId, idToken: result.idToken };
}

export async function completeRegistration({ uid, email, name, role, referredByCode, idToken }) {
  const referralId = generateReferralId();

  const userDoc = {
    uid, email, name, role,
    referralId,
    referredBy: referredByCode || null,
    binanceId: "",
    balance: 0,
    visitsCompleted: 0,
    surfVisitsCompleted: 0,
    referralsCount: 0,
    status: "active",
  };

  await restSetDoc(`users/${uid}`, userDoc, idToken);

  return { ...userDoc, idToken };
}

export async function verifyRegistrationCode(email, code) {
  return verifyCode(email, code);
}

export async function login({ email, password }) {
  const result = await restSignIn(email, password);
  const uid = result.localId;
  const idToken = result.idToken;

  const profile = await restGetDoc(`users/${uid}`, idToken);
  if (!profile) {
    throw new Error("لا يوجد ملف مستخدم مرتبط بهذا الحساب");
  }

  return { authUser: { uid, email: result.email }, profile: { ...profile, idToken, uid } };
}

export async function logout() {
  // لا حاجة لأي إجراء خاص مع REST؛ يتم مسح الحالة في الواجهة
  return true;
}

export async function getUserProfile(uid, idToken) {
  return restGetDoc(`users/${uid}`, idToken);
}
