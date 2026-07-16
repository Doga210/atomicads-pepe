import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyB5k5VJZnW7o3irhPBCls_Uatp1LAm4zBQ",
  authDomain: "atomicads-pepe.firebaseapp.com",
  projectId: "atomicads-pepe",
  storageBucket: "atomicads-pepe.firebasestorage.app",
  messagingSenderId: "648492386742",
  appId: "1:648492386742:web:bd6901f9d5c48f53279917"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});
