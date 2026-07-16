// ------------------------------------------------------------------
// إرسال والتحقق من كود OTP عبر سيرفرنا الخلفي (Node.js + SendGrid).
// الكود نفسه يُخزَّن مؤقتاً في Firestore مع وقت انتهاء صلاحية (5 دقائق).
// ------------------------------------------------------------------

import { doc, setDoc, getDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";

const BACKEND_URL = "https://atomicads-pepe.onrender.com";
const CODE_TTL_MINUTES = 5;

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString(); // 6 أرقام
}

/**
 * يولّد كود تحقق، يخزّنه في Firestore (collection: emailVerifications)
 * ويطلب من السيرفر الخلفي إرساله عبر SendGrid.
 */
export async function sendVerificationCode(email) {
  const code = generateCode();
  const expiresAt = Date.now() + CODE_TTL_MINUTES * 60 * 1000;

  await setDoc(doc(db, "emailVerifications", email), {
    code,
    expiresAt,
    createdAt: serverTimestamp(),
  });

  const response = await fetch(`${BACKEND_URL}/send-code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to_email: email, code }),
  });

  if (!response.ok) {
    throw new Error("فشل إرسال كود التحقق، حاول مرة أخرى");
  }

  return true;
}

/**
 * يتحقق من الكود الذي أدخله المستخدم مقابل المخزَّن في Firestore.
 */
export async function verifyCode(email, inputCode) {
  const ref = doc(db, "emailVerifications", email);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    return { success: false, reason: "لم يتم إرسال كود لهذا البريد أو انتهت صلاحيته" };
  }

  const { code, expiresAt } = snap.data();

  if (Date.now() > expiresAt) {
    await deleteDoc(ref);
    return { success: false, reason: "انتهت صلاحية الكود، اطلب كوداً جديداً" };
  }

  if (inputCode.trim() !== code) {
    return { success: false, reason: "الكود غير صحيح" };
  }

  await deleteDoc(ref);
  return { success: true };
}
