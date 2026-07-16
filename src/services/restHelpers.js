// ------------------------------------------------------------------
// دوال REST مباشرة للتعامل مع Firebase Auth و Firestore
// بديل عن SDK بسبب مشاكل اتصال WebChannel على بعض الأجهزة/الشبكات
// ------------------------------------------------------------------

const API_KEY = "AIzaSyB5k5VJZnW7o3irhPBCls_Uatp1LAm4zBQ";
const PROJECT_ID = "atomicads-pepe";
const AUTH_BASE = "https://identitytoolkit.googleapis.com/v1";
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

// ---------- AUTH ----------

export async function restSignUp(email, password) {
  const res = await fetch(`${AUTH_BASE}/accounts:signUp?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "فشل إنشاء الحساب");
  return data; // { idToken, localId (uid), email, refreshToken, ... }
}

export async function restSignIn(email, password) {
  const res = await fetch(`${AUTH_BASE}/accounts:signInWithPassword?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "بيانات الدخول غير صحيحة");
  return data;
}

// ---------- FIRESTORE (REST) ----------

function fsValueToJs(value) {
  if (value == null) return null;
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return parseInt(value.integerValue, 10);
  if ("doubleValue" in value) return value.doubleValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("nullValue" in value) return null;
  if ("timestampValue" in value) return value.timestampValue;
  if ("mapValue" in value) return fsDocToJs(value.mapValue.fields || {});
  if ("arrayValue" in value) return (value.arrayValue.values || []).map(fsValueToJs);
  return null;
}

function fsDocToJs(fields) {
  const out = {};
  for (const key in fields) {
    out[key] = fsValueToJs(fields[key]);
  }
  return out;
}

function jsValueToFs(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(jsValueToFs) } };
  }
  if (typeof value === "object") {
    return { mapValue: { fields: jsObjToFs(value) } };
  }
  return { stringValue: String(value) };
}

function jsObjToFs(obj) {
  const out = {};
  for (const key in obj) {
    out[key] = jsValueToFs(obj[key]);
  }
  return out;
}

export async function restGetDoc(path, idToken) {
  const res = await fetch(`${FIRESTORE_BASE}/${path}`, {
    headers: idToken ? { Authorization: `Bearer ${idToken}` } : {},
  });
  if (res.status === 404) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "فشل جلب البيانات");
  return fsDocToJs(data.fields || {});
}

export async function restSetDoc(path, obj, idToken) {
  const res = await fetch(`${FIRESTORE_BASE}/${path}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
    },
    body: JSON.stringify({ fields: jsObjToFs(obj) }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "فشل حفظ البيانات");
  return data;
}

export async function restListCollection(collectionName, idToken) {
  const res = await fetch(`${FIRESTORE_BASE}/${collectionName}`, {
    headers: idToken ? { Authorization: `Bearer ${idToken}` } : {},
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "فشل جلب القائمة");
  return (data.documents || []).map((d) => ({
    id: d.name.split("/").pop(),
    ...fsDocToJs(d.fields || {}),
  }));
}
