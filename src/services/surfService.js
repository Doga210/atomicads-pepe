// ------------------------------------------------------------------
// خدمة Auto Surf عبر REST API مباشرة (بديل SDK بسبب مشاكل اتصال)
// ------------------------------------------------------------------
import { restListCollection, restGetDoc, restSetDoc } from "./restHelpers";

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function getActiveSurfLinks(idToken) {
  const links = await restListCollection("surfLinks", idToken);
  const active = links.filter((l) => l.active === true);
  return shuffleArray(active);
}

export async function recordSurfVisit({ uid, linkId, idToken }) {
  const link = await restGetDoc(`surfLinks/${linkId}`, idToken);
  if (!link) throw new Error("الرابط غير موجود");
  if (!link.active) throw new Error("هذا الرابط غير مفعّل حاليًا");

  const reward = link.reward || 0;

  const userData = await restGetDoc(`users/${uid}`, idToken);
  const currentBalance = userData?.balance || 0;
  const currentVisits = userData?.surfVisitsCompleted || 0;

  await restSetDoc(
    `users/${uid}`,
    {
      ...userData,
      balance: currentBalance + reward,
      surfVisitsCompleted: currentVisits + 1,
    },
    idToken
  );

  return reward;
}
