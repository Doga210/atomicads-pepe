// src/services/smartLinkService.js
// ------------------------------------------------------------------
// إدارة حملات Smart Link: يحدد المعلن رابطاً مختلفاً لكل دولة يستهدفها.
// كل وثيقة في collection "smartCampaigns" تحمل:
//   - advertiserUid, title
//   - countryLinks: { "SA": "https://...", "EG": "https://...", ... }
//   - status: "active" | "paused"
// ------------------------------------------------------------------

import {
  addDoc,
  collection,
  doc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase/config";

/**
 * ينشئ حملة Smart Link جديدة.
 * countryLinks: كائن { countryCode: url } لكل دولة يريد المعلن استهدافها.
 */
export async function createSmartCampaign({ advertiserUid, title, countryLinks }) {
  const docRef = await addDoc(collection(db, "smartCampaigns"), {
    advertiserUid,
    title,
    countryLinks,
    status: "active",
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

/**
 * يرجع كل حملات Smart Link الخاصة بمعلن معيّن.
 */
export async function getAdvertiserSmartCampaigns(advertiserUid) {
  const q = query(
    collection(db, "smartCampaigns"),
    where("advertiserUid", "==", advertiserUid)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * يبحث عن حملة Smart Link نشطة تستهدف دولة معيّنة، ويرجع رابطها.
 * إن لم توجد حملة لهذه الدولة تحديداً، يرجع null (لا يوجد إعلان مناسب).
 */
export async function getSmartLinkForCountry(countryCode) {
  const q = query(
    collection(db, "smartCampaigns"),
    where("status", "==", "active")
  );
  const snap = await getDocs(q);
  const matching = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((c) => c.countryLinks && c.countryLinks[countryCode]);

  if (matching.length === 0) return null;

  const random = matching[Math.floor(Math.random() * matching.length)];
  return {
    campaignId: random.id,
    url: random.countryLinks[countryCode],
  };
}

export async function updateSmartCampaign(campaignId, updates) {
  await updateDoc(doc(db, "smartCampaigns", campaignId), updates);
}

export async function deleteSmartCampaign(campaignId) {
  await deleteDoc(doc(db, "smartCampaigns", campaignId));
}

export async function toggleSmartCampaignStatus(campaignId, currentStatus) {
  const newStatus = currentStatus === "active" ? "paused" : "active";
  await updateDoc(doc(db, "smartCampaigns", campaignId), { status: newStatus });
  return newStatus;
}
