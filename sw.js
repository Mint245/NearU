// NearU service worker: รับ Push Notification จาก Firebase Cloud Messaging
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyD41qtQUKMrYGZu8vmtgEXugBYYVCyPAhI",
  authDomain: "nearu-e5504.firebaseapp.com",
  databaseURL: "https://nearu-e5504-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "nearu-e5504",
  storageBucket: "nearu-e5504.firebasestorage.app",
  messagingSenderId: "916854226877",
  appId: "1:916854226877:web:60fd426bcfd6362d715cd4"
});

// ข้อความที่ส่งมาแบบ notification จะถูกแสดงเองโดย Firebase
firebase.messaging();
