import { getApps, initializeApp } from "firebase/app";
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "levup-market.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "levup-market",
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID || "543755432256",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:543755432256:web:c425d19674e1303df30aa5",
};
export function getFirebaseApp() {
  return (
    getApps().find((app) => app.name === "levup-google") ??
    initializeApp(firebaseConfig, "levup-google")
  );
}
