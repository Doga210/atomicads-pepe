import { useState, useEffect, useMemo } from "react";
import { Search, Save, LogOut } from "lucide-react";
import { getAllPricing, setCountryPricing, DEFAULT_CPM } from "./services/pricingService";
import { logout } from "./services/authService";
import countries from "./data/countries";

export default function AdminPricing() {
  const [pricing, setPricing] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [savingCode, setSavingCode] = useState(null);
  const [savedCode, setSavedCode] = useState(null);
  const [editedValues, setEditedValues] = useState({});

  useEffect(() => {
    loadPricing();
  }, []);

  async function loadPricing() {
    setLoading(true);
    try {
      const data = await getAllPricing();
      setPricing(data);
    } finally {
      setLoading(false);
    }
  }

  const filteredCountries = useMemo(() => {
    if (!search.trim()) return countries;
    const q = search.trim().toLowerCase();
    return countries.filter(
      (c) => c.name.includes(search.trim()) || c.code.toLowerCase().includes(q)
    );
  }, [search]);

  function getValue(code) {
    if (code in editedValues) return editedValues[code];
    return pricing[code] ?? DEFAULT_CPM;
  }

  function handleChange(code, value) {
    setEditedValues((prev) => ({ ...prev, [code]: value }));
  }

  async function handleSave(code) {
    const value = editedValues[code];
    if (value === undefined) return;
    setSavingCode(code);
    try {
      await setCountryPricing(code, value);
      setPricing((prev) => ({ ...prev, [code]: Number(value) }));
      setEditedValues((prev) => {
        const next = { ...prev };
        delete next[code];
        return next;
      });
      setSavedCode(code);
      setTimeout(() => setSavedCode(null), 1500);
    } finally {
      setSavingCode(null);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-2xl font-bold text-yellow-400">أسعار الزيارات (CPM)</h1>
          <button
            onClick={() => logout()}
            className="text-gray-400 hover:text-white p-2"
            aria-label="تسجيل الخروج"
          >
            <LogOut size={20} />
          </button>
        </div>
        <p className="text-gray-400 text-sm mb-5">
          حدد سعر كل 1000 مشاهدة لكل دولة، بالـ PEPE
        </p>

        <div className="relative mb-4">
          <Search
            size={18}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن دولة..."
            className="w-full bg-gray-900 border border-gray-800 rounded-lg pr-10 pl-4 py-2.5 text-white focus:outline-none focus:border-yellow-500"
          />
        </div>

        {loading ? (
          <p className="text-gray-400 text-center py-10">جاري تحميل الأسعار...</p>
        ) : (
          <div className="space-y-2">
            {filteredCountries.map((country) => {
              const value = getValue(country.code);
              const isEdited = country.code in editedValues;
              const isSaving = savingCode === country.code;
              const isSaved = savedCode === country.code;

              return (
                <div
                  key={country.code}
                  className="flex items-center gap-3 bg-gray-900 border border-gray-800 rounded-lg px-4 py-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{country.name}</p>
                    <p className="text-xs text-gray-500">{country.code}</p>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={value}
                    onChange={(e) => handleChange(country.code, e.target.value)}
                    className="w-24 bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-center text-white focus:outline-none focus:border-yellow-500"
                  />
                  <button
                    onClick={() => handleSave(country.code)}
                    disabled={!isEdited || isSaving}
                    className={`shrink-0 rounded-lg p-2 transition ${
                      isSaved
                        ? "bg-green-600 text-white"
                        : isEdited
                        ? "bg-yellow-500 hover:bg-yellow-400 text-gray-950"
                        : "bg-gray-800 text-gray-600 cursor-not-allowed"
                    }`}
                    aria-label="حفظ"
                  >
                    <Save size={16} />
                  </button>
                </div>
              );
            })}
            {filteredCountries.length === 0 && (
              <p className="text-gray-500 text-center py-10">لا توجد نتائج</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
