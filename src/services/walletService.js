// ------------------------------------------------------------------
// إدارة Binance ID الخاص بالمستخدم، وإنشاء طلبات السحب (تُدفع يدوياً
// من الأدمن لاحقاً عبر لوحة التحكم).
// ------------------------------------------------------------------

import {
  doc,
  updateDoc,
  addDoc,
  collection,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";
import { db } from "../firebase/config";

export const CASHOUT_THRESHOLD = 1000;

export async function saveBinanceId(uid, binanceId) {
  await updateDoc(doc(db, "users", uid), { binanceId: binanceId.trim() });
}

/**
 * ينشئ طلب سحب بحالة "pending"، ويصفّر رصيد المستخدم في نفس العملية
 * (transaction) لمنع السحب المزدوج أو التلاعب بالتوقيت.
 */
export async function requestWithdrawal({ uid, name, referralId, binanceId, amount }) {
  const userRef = doc(db, "users", uid);

  await runTransaction(db, async (transaction) => {
    const userSnap = await transaction.get(userRef);
    const currentBalance = userSnap.data().balance || 0;

    if (currentBalance < CASHOUT_THRESHOLD) {
      throw new Error("الرصيد أقل من الحد الأدنى للسحب");
    }
    if (currentBalance !== amount) {
      throw new Error("قيمة السحب لا تطابق الرصيد الحالي");
    }

    // إنشاء سجل السحب
    const withdrawalRef = doc(collection(db, "withdrawals"));
    transaction.set(withdrawalRef, {
      uid,
      name,
      referralId,
      binanceId,
      amount,
      status: "pending",
      requestedAt: serverTimestamp(),
    });

    // خصم الرصيد فوراً (يُعاد إن رُفض الطلب من الأدمن)
    transaction.update(userRef, { balance: 0 });
  });
}
