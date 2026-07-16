import { useState, useEffect, useMemo } from "react";
import { Plus, Trash2, LogOut, Link2, ToggleLeft, ToggleRight, Pencil } from "lucide-react";
import { logout } from "./services/authService";
import {
  createSmartCampaign,
  updateSmartCampaign,
  getAdvertiserSmartCampaigns,
  toggleSmartCampaignStatus,
  deleteSmartCampaign,
} from "./services/smartLinkService";
import countries from "./data/countries";

export default function AdvertiserSmartLink({ user }) {
  const [view, setView] = useState("list"); // "list" | "create"
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingCampaign, setEditingCampaign] = useState(null);

  useEffect(() => {
    loadCampaigns();
  }, []);

  async function loadCampaigns() {
    setLoading(true);
    try {
      const data = await getAdvertiserSmartCampaigns(user.uid);
      setCampaigns(data);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Header user={user} />

      <main className="max-w-md mx-auto px-4 pb-10">
        {view === "list" && (
          <ListView
            campaigns={campaigns}
            loading={loading}
            onCreate={() => {
              setEditingCampaign(null);
              setView("create");
            }}
            onEdit={(campaign) => {
              setEditingCampaign(campaign);
              setView("create");
            }}
            onRefresh={loadCampaigns}
          />
        )}
        {view === "create" && (
          <CreateView
            user={user}
            editingCampaign={editingCampaign}
            onDone={() => {
              setView("list");
              setEditingCampaign(null);
              loadCampaigns();
            }}
            onCancel={() => setView("list")}
          />
        )}
      </main>
    </div>
  );
}

function Header({ user }) {
  async function handleLogout() {
    await logout();
  }
  return (
    <header className="flex items-center justify-between px-4 py-4 border-b border-gray-800">
      <div>
        <p className="text-sm text-gray-400">لوحة المعلن</p>
        <p className="font-bold text-yellow-400">{user.name}</p>
      </div>
      <button
        onClick={handleLogout}
        className="text-gray-400 hover:text-white p-2"
        aria-label="تسجيل الخروج"
      >
        <LogOut size={20} />
      </button>
    </header>
  );
}

function ListView({ campaigns, loading, onCreate, onEdit, onRefresh }) {
  return (
    <div className="pt-6 space-y-4">
      <button
        onClick={onCreate}
        className="w-full bg-yellow-500 hover:bg-yellow-400 text-gray-950 font-bold rounded-xl py-4 flex items-center justify-center gap-2 transition"
      >
        <Plus size={20} />
        إنشاء حملة Smart Link جديدة
      </button>

      {loading ? (
        <p className="text-gray-400 text-center py-10">جاري التحميل...</p>
      ) : campaigns.length === 0 ? (
        <p className="text-gray-500 text-center py-10">لا توجد حملات بعد</p>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <CampaignCard key={c.id} campaign={c} onChanged={onRefresh} onEdit={onEdit} />
          ))}
        </div>
      )}
    </div>
  );
}

function CampaignCard({ campaign, onChanged, onEdit }) {
  const [busy, setBusy] = useState(false);
  const countryCount = Object.keys(campaign.countryLinks || {}).length;

  async function handleToggle() {
    setBusy(true);
    try {
      await toggleSmartCampaignStatus(campaign.id, campaign.status);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("هل تريد حذف هذه الحملة نهائياً؟")) return;
    setBusy(true);
    try {
      await deleteSmartCampaign(campaign.id);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold truncate">{campaign.title}</p>
          <p className="text-xs text-gray-500 mt-1">{countryCount} دولة مستهدفة</p>
        </div>
        <span
          className={`shrink-0 text-xs px-2 py-1 rounded-full ${
            campaign.status === "active"
              ? "bg-green-950 text-green-400"
              : "bg-gray-800 text-gray-400"
          }`}
        >
          {campaign.status === "active" ? "نشطة" : "متوقفة"}
        </span>
      </div>

      <div className="flex items-center gap-2 mt-3">
        <button
          onClick={() => onEdit(campaign)}
          disabled={busy}
          className="flex-1 flex items-center justify-center gap-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 rounded-lg py-2 text-sm transition"
        >
          <Pencil size={16} className="text-yellow-400" />
          تعديل
        </button>
        <button
          onClick={handleToggle}
          disabled={busy}
          className="flex-1 flex items-center justify-center gap-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 rounded-lg py-2 text-sm transition"
        >
          {campaign.status === "active" ? (
            <ToggleRight size={16} className="text-green-400" />
          ) : (
            <ToggleLeft size={16} className="text-gray-500" />
          )}
          {campaign.status === "active" ? "إيقاف" : "تفعيل"}
        </button>
        <button
          onClick={handleDelete}
          disabled={busy}
          className="p-2 bg-gray-800 hover:bg-red-950 hover:text-red-400 disabled:opacity-50 rounded-lg transition"
          aria-label="حذف"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}

function normalizeArabic(str) {
  return str
    .replace(/[إأآا]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function CreateView({ user, editingCampaign, onDone, onCancel }) {
  const isEditing = Boolean(editingCampaign);
  const [title, setTitle] = useState(editingCampaign?.title || "");
  const [search, setSearch] = useState("");
  const [showList, setShowList] = useState(false);
  const [selectedCountries, setSelectedCountries] = useState(
    editingCampaign ? Object.keys(editingCampaign.countryLinks || {}) : []
  );
  const [links, setLinks] = useState(editingCampaign?.countryLinks || {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const filteredCountries = useMemo(() => {
    const available = countries.filter((c) => !selectedCountries.includes(c.code));
    if (!search.trim()) return available.slice(0, 8);
    const q = normalizeArabic(search.trim());
    return available
      .filter(
        (c) =>
          normalizeArabic(c.name).includes(q) ||
          c.code.toLowerCase().includes(search.trim().toLowerCase())
      )
      .slice(0, 8);
  }, [search, selectedCountries]);

  function addCountry(code) {
    setSelectedCountries((prev) => [...prev, code]);
    setSearch("");
  }

  function removeCountry(code) {
    setSelectedCountries((prev) => prev.filter((c) => c !== code));
    setLinks((prev) => {
      const next = { ...prev };
      delete next[code];
      return next;
    });
  }

  function handleLinkChange(code, url) {
    setLinks((prev) => ({ ...prev, [code]: url }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("أدخل عنواناً للحملة");
      return;
    }
    if (selectedCountries.length === 0) {
      setError("اختر دولة واحدة على الأقل");
      return;
    }
    const missing = selectedCountries.filter((c) => !links[c]?.trim());
    if (missing.length > 0) {
      setError("أدخل رابطاً لكل دولة مختارة");
      return;
    }

    setSaving(true);
    try {
      const countryLinks = {};
      selectedCountries.forEach((code) => {
        countryLinks[code] = links[code].trim();
      });

      if (isEditing) {
        await updateSmartCampaign(editingCampaign.id, {
          title: title.trim(),
          countryLinks,
        });
      } else {
        await createSmartCampaign({
          advertiserUid: user.uid,
          title: title.trim(),
          countryLinks,
        });
      }
      onDone();
    } catch (err) {
      setError("حدث خطأ أثناء حفظ الحملة");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="pt-6 space-y-4">
      <button
        type="button"
        onClick={onCancel}
        className="text-gray-400 hover:text-white text-sm"
      >
        ← رجوع
      </button>

      <div>
        <label className="block text-sm text-gray-400 mb-1">عنوان الحملة</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: حملة رمضان الخليج"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-yellow-500"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1">اختر الدول المستهدفة</label>
        <button
          type="button"
          onClick={() => setShowList((prev) => !prev)}
          className="w-full flex items-center justify-between bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-gray-300 hover:border-yellow-500 transition"
        >
          <span>{showList ? "إخفاء قائمة الدول" : "اضغط لاختيار الدول"}</span>
          <span className="text-yellow-400 text-lg">+</span>
        </button>

        {showList && (
          <div className="mt-2 space-y-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن دولة..."
              autoFocus
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-yellow-500"
            />
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden max-h-64 overflow-y-auto">
              {filteredCountries.length > 0 ? (
                filteredCountries.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => addCountry(c.code)}
                    className="w-full text-right px-4 py-2.5 hover:bg-gray-800 transition text-sm border-b border-gray-800 last:border-0"
                  >
                    {c.name} <span className="text-gray-500 text-xs">({c.code})</span>
                  </button>
                ))
              ) : (
                <p className="text-gray-500 text-sm text-center py-4">لا توجد نتائج</p>
              )}
            </div>
          </div>
        )}
      </div>

      {selectedCountries.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-gray-400">أدخل رابطاً مخصصاً لكل دولة:</p>
          {selectedCountries.map((code) => {
            const country = countries.find((c) => c.code === code);
            return (
              <div key={code} className="bg-gray-900 border border-gray-800 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">
                    {country?.name} <span className="text-gray-500 text-xs">({code})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCountry(code)}
                    className="text-gray-500 hover:text-red-400"
                    aria-label="إزالة"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <Link2 size={14} className="text-gray-500 shrink-0" />
                  <input
                    type="url"
                    value={links[code] || ""}
                    onChange={(e) => handleLinkChange(code, e.target.value)}
                    placeholder="https://example.com/offer"
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-500"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <div className="bg-red-950 border border-red-700 text-red-300 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-gray-950 font-bold rounded-xl py-3.5 transition"
      >
        {saving ? "جاري الحفظ..." : isEditing ? "حفظ التعديلات" : "إنشاء الحملة"}
      </button>
    </form>
  );
}
