// src/services/publisherStatsService.js
// ------------------------------------------------------------------
// يجلب إحصائيات الناشر: إجمالي عدد الزيارات، إجمالي الأرباح،
// وقائمة بآخر الزيارات المسجلة (تاريخ، دولة، ربح كل زيارة).
// ------------------------------------------------------------------
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase/config";

const RECENT_VISITS_LIMIT = 20;

/**
 * يرجع:
 * {
 *   totalVisits: number,
 *   totalEarnings: number,
 *   recentVisits: [{ id, countryCode, deviceType, earning, timestamp }]
 * }
 */
export async function getPublisherStats(publisherUid) {
  const q = query(
    collection(db, "smartLinkVisits"),
    where("publisherUid", "==", publisherUid),
    orderBy("timestamp", "desc"),
    limit(RECENT_VISITS_LIMIT)
  );

  const snap = await getDocs(q);

  const recentVisits = snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      countryCode: data.countryCode || "XX",
      deviceType: data.deviceType || "unknown",
      earning: data.earning || 0,
      timestamp: data.timestamp ? data.timestamp.toDate() : null,
    };
  });

  const allQ = query(
    collection(db, "smartLinkVisits"),
    where("publisherUid", "==", publisherUid)
  );
  const allSnap = await getDocs(allQ);

  let totalVisits = 0;
  let totalEarnings = 0;
  allSnap.forEach((d) => {
    totalVisits += 1;
    totalEarnings += d.data().earning || 0;
  });
  totalEarnings = Math.round(totalEarnings * 10000) / 10000;

  return { totalVisits, totalEarnings, recentVisits };
}
