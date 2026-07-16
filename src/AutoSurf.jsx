import { useState, useEffect, useCallback, useRef } from "react";
import { getActiveSurfLinks, recordSurfVisit } from "./services/surfService";
import { auth } from "./firebase/config";

export default function AutoSurf() {
  const [links, setLinks] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalEarned, setTotalEarned] = useState(0);
  const [isCrediting, setIsCrediting] = useState(false);
  const [creditError, setCreditError] = useState("");
  const timerRef = useRef(null);

  const currentLink = links[currentIndex] || null;

  useEffect(() => {
    (async () => {
      try {
        const activeLinks = await getActiveSurfLinks();
        if (activeLinks.length === 0) {
          setError("لا توجد روابط متاحة حاليًا، حاول لاحقًا.");
        } else {
          setLinks(activeLinks);
          setSecondsLeft(activeLinks[0].duration || 15);
        }
      } catch (e) {
        console.error(e);
        setError("حدث خطأ أثناء تحميل الروابط.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const goToNextLink = useCallback(() => {
    setCurrentIndex((prev) => {
      const next = prev + 1;
      if (next >= links.length) return 0;
      return next;
    });
  }, [links.length]);

  const handleCountdownFinish = useCallback(async () => {
    const user = auth.currentUser;
    if (!user || !currentLink) return;

    setIsCrediting(true);
    setCreditError("");
    try {
      const idToken = await user.getIdToken();
      const reward = await recordSurfVisit({
        uid: user.uid,
        linkId: currentLink.id,
        idToken,
      });
      setTotalEarned((prev) => prev + reward);
    } catch (e) {
      console.error("فشل تسجيل الزيارة:", e);
      setCreditError(e.message || "فشل إضافة الرصيد لهذه الزيارة");
    } finally {
      setIsCrediting(false);
      goToNextLink();
    }
  }, [currentLink, goToNextLink]);

  useEffect(() => {
    if (!currentLink) return;

    setSecondsLeft(currentLink.duration || 15);
    clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleCountdownFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, links]);

  if (loading) {
    return <div className="p-6 text-center">جاري تحميل الروابط...</div>;
  }

  if (error) {
    return <div className="p-6 text-center text-red-500">{error}</div>;
  }

  return (
    <div className="flex flex-col items-center gap-4 p-4">
      <div className="w-full flex justify-between items-center max-w-3xl">
        <span className="text-sm text-gray-500">
          رابط {currentIndex + 1} من {links.length}
        </span>
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-green-600">
            الأرباح هذه الجلسة: {totalEarned} PEPE
          </span>
          <div className="bg-black text-white text-sm font-bold rounded-full w-9 h-9 flex items-center justify-center shrink-0">
            {secondsLeft}
          </div>
        </div>
      </div>

      <div className="w-full max-w-3xl aspect-video border rounded-lg overflow-hidden bg-gray-100">
        {currentLink && (
          <iframe
            key={currentLink.id}
            src={currentLink.url}
            title={`surf-link-${currentLink.id}`}
            className="w-full h-full"
            sandbox="allow-scripts allow-same-origin allow-popups"
          />
        )}
      </div>

      {isCrediting && (
        <p className="text-sm text-gray-400">جاري تسجيل الزيارة...</p>
      )}
      {creditError && (
        <p className="text-sm text-red-500">{creditError}</p>
      )}
    </div>
  );
}
