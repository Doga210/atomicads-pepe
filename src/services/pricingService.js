// src/services/pricingService.js
// ------------------------------------------------------------------
// إدارة أسعار الزيارة (CPM) لكل دولة، يحددها الأدمن فقط.
// كل وثيقة في collection "pricing" مفتاحها كود الدولة (ISO 3166-1 alpha-2)
// مثل "SA", "EG", "AE"، وتحتوي على cpm (سعر كل 1000 مشاهدة بالـ PEPE).
// ------------------------------------------------------------------

import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase/config";

export const DEFAULT_CPM = 0;

/**
 * يرجع كل أسعار الدول المخزَّنة كخريطة { countryCode: cpm }.
 * الدول غير الموجودة في القاعدة تعتبر سعرها DEFAULT_CPM.
 */
export async function getAllPricing() {
  const snap = await getDocs(collection(db, "pricing"));
  const map = {};
  snap.forEach((d) => {
    map[d.id] = d.data().cpm;
  });
  return map;
}

/**
 * يرجع سعر دولة واحدة (أو DEFAULT_CPM لو غير محدد).
 */
export async function getCountryPricing(countryCode) {
  const snap = await getDoc(doc(db, "pricing", countryCode));
  return snap.exists() ? snap.data().cpm : DEFAULT_CPM;
}

/**
 * يستخدمها الأدمن فقط: يحدّث سعر CPM لدولة معيّنة.
 */
export async function setCountryPricing(countryCode, cpm) {
  await setDoc(doc(db, "pricing", countryCode), {
    cpm: Number(cpm),
    updatedAt: serverTimestamp(),
  });
}
