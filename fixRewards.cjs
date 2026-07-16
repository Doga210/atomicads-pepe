const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs, doc, updateDoc } = require("firebase/firestore");

const firebaseConfig = {
  apiKey: "AIzaSyB5k5VJZnW7o3irhPBCls_Uatp1LAm4zBQ",
  authDomain: "atomicads-pepe.firebaseapp.com",
  projectId: "atomicads-pepe",
  storageBucket: "atomicads-pepe.firebasestorage.app",
  messagingSenderId: "648492386742",
  appId: "1:648492386742:web:bd6901f9d5c48f53279917"
};

const db = getFirestore(initializeApp(firebaseConfig));

async function fixRewards() {
  const snap = await getDocs(collection(db, "surfLinks"));
  console.log(`تم العثور على ${snap.docs.length} رابط، جاري تحديث المكافأة إلى 1 PEPE...`);
  for (const d of snap.docs) {
    await updateDoc(doc(db, "surfLinks", d.id), { reward: 1 });
    console.log(`✓ ${d.id} تم تحديثه إلى reward: 1`);
  }
  console.log("--- تم تحديث كل الروابط بنجاح ---");
  process.exit(0);
}

fixRewards().catch((err) => {
  console.error("خطأ:", err);
  process.exit(1);
});
