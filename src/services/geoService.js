// src/services/geoService.js
// ------------------------------------------------------------------
// تحديد دولة الزائر عبر عنوان IP باستخدام خدمة مجانية (ipapi.co).
// لا يحتاج مفتاح API لعدد محدود من الطلبات يومياً (كافٍ للبداية).
// ------------------------------------------------------------------

export async function detectVisitorCountry() {
  try {
    const response = await fetch("https://ipwho.is/");
    if (!response.ok) throw new Error("geo lookup failed with status " + response.status);
    const data = await response.json();
    if (data.success === false) throw new Error(data.message || "geo lookup unsuccessful");
    return { code: data.country_code || null, error: null };
  } catch (err) {
    return { code: null, error: err.message || String(err) };
  }
}

/**
 * يحدد نوع الجهاز بشكل مبسط من user agent المتصفح.
 */
export function detectDeviceType() {
  const ua = navigator.userAgent || "";
  if (/Mobi|Android|iPhone|iPad/i.test(ua)) return "mobile";
  return "desktop";
}
