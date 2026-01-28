// firebaseConfig.ts
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBGMwXDApdJgNYyiCYZy3eqtS_HNMp_EoY",
  authDomain: "qr-studio-13892.firebaseapp.com",
  projectId: "qr-studio-13892",
  storageBucket: "qr-studio-13892.firebasestorage.app",
  messagingSenderId: "620482813319",
  appId: "1:620482813319:web:88d71861f81e1eac6c4722",
  measurementId: "G-7L30DNEW6L"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
