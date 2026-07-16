// ------------------------------------------------------------------
// إنشاء حملات المعلنين، وتسجيل "إشعار دفع" يظهر فوراً في لوحة الأدمن
// (اسم/معرّف من دفع + الحملة التي اختارها + المبلغ)، بانتظار تأكيد
// الأدمن اليدوي بعد التحقق من استلام التحويل على Binance ID: 481728099.
// ------------------------------------------------------------------

import {
  addDoc,
  collection,
  doc,
  updateDoc,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";
import { db } from "../firebase/config";

export const APP_BINANCE_ID = "481728099";

export const CAMPAIGN_TIERS = [
  { visits: 100, price: 0.5 },
  { visits: 250, price: 1 },
  { visits: 500, price: 2 },
];

/**
 * ينشئ الحملة بحالة "pending" + سجل إشعار دفع منفصل يسهل على الأدمن
 * مراجعته (يحتوي معرّف الدافع الذي أدخله المعلن والحملة والمبلغ).
 */
export async function createCampaignWithPaymentNotice({
  advertiserUid,
  advertiserName,
  url,
  banner,
  tier, // { visits, price }
  payerBinanceId, // المعرّف الذي دفع منه المعلن (يُدخله بنفسه للمطابقة)
}) {
  const campaignRef = await addDoc(collection(db, "campaigns"), {
    advertiserUid,
    advertiserName,
    url,
    banner,
    visitsTotal: tier.visits,
    visitsLeft: tier.visits,
    price: tier.price,
    status: "pending", // pending -> active -> completed
    createdAt: serverTimestamp(),
  });

  // إشعار الدفع المنفصل الذي تراه لوحة الأدمن فوراً
  await addDoc(collection(db, "paymentNotices"), {
    campaignId: campaignRef.id,
    advertiserUid,
    advertiserName,
    payerBinanceId,
    amount: tier.price,
    tierLabel: `${tier.visits} زيارة`,
    status: "pending", // pending -> confirmed -> rejected
    createdAt: serverTimestamp(),
  });

  return campaignRef.id;
}

/**
 * يستخدمها الأدمن فقط: يؤكد استلام الدفع فعلياً على بينانس،
 * فيفعّل الحملة المرتبطة.
 */
export async function confirmPaymentAndActivateCampaign({ noticeId, campaignId }) {
  await runTransaction(db, async (transaction) => {
    const noticeRef = doc(db, "paymentNotices", noticeId);
    const campaignRef = doc(db, "campaigns", campaignId);

    transaction.update(noticeRef, { status: "confirmed" });
    transaction.update(campaignRef, { status: "active" });
  });
}

export async function rejectPaymentNotice(noticeId) {
  await updateDoc(doc(db, "paymentNotices", noticeId), { status: "rejected" });
}
