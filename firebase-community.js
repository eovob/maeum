import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  query,
  orderBy,
  limit,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyATAHy0iJlVn0VQ8tYWfeFWPV0b8bzpofU",
  authDomain: "maeum-ad98e.firebaseapp.com",
  projectId: "maeum-ad98e",
  storageBucket: "maeum-ad98e.firebasestorage.app",
  messagingSenderId: "876881465678",
  appId: "1:876881465678:web:5185161e43bd534c54ce1f",
  measurementId: "G-1QDXWYMGCH",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const postsCol = collection(db, "community_posts");

window.MaeumgyeolFirebase = {
  async fetchPosts(maxCount = 30) {
    const q = query(postsCol, orderBy("createdAt", "desc"), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  },

  async createPost(post) {
    const payload = {
      mood: post.mood || "peaceful",
      quoteText: String(post.quoteText || "").slice(0, 160),
      source: String(post.source || "").slice(0, 80),
      note: String(post.note || "").trim().slice(0, 140),
      author: String(post.author || "도반").slice(0, 20),
      likes: 0,
      createdAt: Date.now(),
    };
    const ref = await addDoc(postsCol, payload);
    return { id: ref.id, ...payload, isSeed: false };
  },
};
