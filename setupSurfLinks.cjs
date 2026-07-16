const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc } = require("firebase/firestore");

const firebaseConfig = {
  apiKey: "AIzaSyB5k5VJZnW7o3irhPBCls_Uatp1LAm4zBQ",
  authDomain: "atomicads-pepe.firebaseapp.com",
  projectId: "atomicads-pepe",
  storageBucket: "atomicads-pepe.firebasestorage.app",
  messagingSenderId: "648492386742",
  appId: "1:648492386742:web:bd6901f9d5c48f53279917"
};

const db = getFirestore(initializeApp(firebaseConfig));

const links = [
  "https://omg10.com/4/11272346",
  "https://omg10.com/4/11272345",
  "https://omg10.com/4/9767837",
  "https://omg10.com/4/6621345",
  "https://omg10.com/4/5080586",
  "https://omg10.com/4/5080585",
  "https://omg10.com/4/11245064",
  "https://omg10.com/4/11248943",
  "https://omg10.com/4/9732065",
  "https://omg10.com/4/11233434",
  "https://omg10.com/4/11272623",
  "https://omg10.com/4/11272622",
  "https://omg10.com/4/11272621",
  "https://omg10.com/4/11272620",
  "https://omg10.com/4/11272619",
  "https://omg10.com/4/11272618",
  "https://omg10.com/4/11272617",
  "https://omg10.com/4/11272612",
  "https://omg10.com/4/11272611",
  "https://omg10.com/4/11272610",
];

const DURATION_SECONDS = 15;
const REWARD_PER_VISIT = 10;

async function setup() {
  console.log(`جاري إضافة ${links.length} رابط إلى collection "surfLinks"...`);
  for (let i = 0; i < links.length; i++) {
    const order = i + 1;
    const linkId = "link_" + order;
    await setDoc(doc(db, "surfLinks", linkId), {
      url: links[i],
      order: order,
      duration: DURATION_SECONDS,
      reward: REWARD_PER_VISIT,
      active: true,
    });
    console.log(`✓ ${linkId}: ${links[i]}`);
  }
  console.log("--- تمت إضافة جميع الروابط بنجاح ---");
  process.exit(0);
}

setup().catch((err) => {
  console.error("حدث خطأ:", err);
  process.exit(1);
});
