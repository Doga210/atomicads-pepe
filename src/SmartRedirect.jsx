import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { detectVisitorCountry, detectDeviceType } from "./services/geoService";
import {
  findPublisherByReferralId,
} from "./services/smartLinkVisitService";
import { getSmartLinkForCountry } from "./services/smartLinkService";
import { recordSmartLinkVisit } from "./services/smartLinkVisitService";

/**
 * صفحة التوجيه: تُفتح عبر رابط مثل /s/2208 (2208 = رقم إحالة الناشر).
 * تحدد دولة الزائر، تبحث عن حملة معلن تستهدف هذه الدولة، تسجل الزيارة
 * وتضيف الربح لرصيد الناشر، ثم تحوّل الزائر لرابط الإعلان.
 */
export default function SmartRedirect() {
  const { referralId } = useParams();
  const [status, setStatus] = useState("جاري التحميل...");

  useEffect(() => {
    handleRedirect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referralId]);

  async function handleRedirect() {
    try {
      const publisher = await findPublisherByReferralId(referralId);
      if (!publisher) {
        setStatus("رابط غير صالح");
        return;
      }

      const geoResult = await detectVisitorCountry();
      const countryCode = geoResult.code;
      const deviceType = detectDeviceType();

      if (geoResult.error) {
        setStatus(`خطأ تحديد الدولة: ${geoResult.error}`);
        return;
      }

      const match = await getSmartLinkForCountry(countryCode || "XX");

      if (!match) {
        setStatus(`لا يوجد عرض متاح لموقعك حالياً (الدولة المكتشفة: ${countryCode || "غير معروفة"})`);
        return;
      }

      await recordSmartLinkVisit({
        publisherUid: publisher.uid,
        countryCode,
        deviceType,
        targetUrl: match.url,
      });

      window.location.href = match.url;
    } catch (err) {
      console.error("SmartRedirect error:", err);
      setStatus(`حدث خطأ: ${err.message || err}`);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center px-4">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-gray-700 border-t-yellow-500 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400">{status}</p>
      </div>
    </div>
  );
}
