
// src/services/smartLinkVisitService.js
import {
  addDoc,
  collection,
  doc,
  runTransaction,
  serverTimestamp,
  query,
  where,
  getDocs,
  increment,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { getCountryPricing } from "./pricingService";

const PUBLISHER_SHARE = 0.7;

async function findPublisherByReferralId(referralId) {
  const q = query(collection(db, "users"), where("referralId", "==", referralId));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { uid: snap.docs[0].id, ...snap.docs[0].data() };
}

export async function recordSmartLinkVisit({
  publisherUid,
  countryCode,
  deviceType,
  targetUrl,
}) {
  const cpm = await getCountryPricing(countryCode || "XX");
  const earning = Math.round(((cpm / 1000) * PUBLISHER_SHARE) * 10000) / 10000;

  await addDoc(collection(db, "smartLinkVisits"), {
    publisherUid,
    countryCode: countryCode || "XX",
    deviceType: deviceType || "unknown",
    targetUrl,
    earning,
    timestamp: serverTimestamp(),
  });

  if (earning > 0) {
    const userRef = doc(db, "users", publisherUid);
    await runTransaction(db, async (transaction) => {
      transaction.update(userRef, { balance: increment(earning) });
    });
  }

  return earning;
}

export { findPublisherByReferralId };
