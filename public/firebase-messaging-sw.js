importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyCE7roFiQFSXFd5-4PbMLhBhwIcrsFQ-ds",
  authDomain: "sync-69767.firebaseapp.com",
  projectId: "sync-69767",
  storageBucket: "sync-69767.firebasestorage.app",
  messagingSenderId: "230989353410",
  appId: "1:230989353410:web:ebe902d950daf10e3a065b",
});

const messaging = firebase.messaging();

// Handle background messages (tab not focused)
messaging.onBackgroundMessage(function(payload) {
  console.log('[SW] Background message:', payload);
  const { title = 'Sync Notification', body = '' } = payload.notification || {};
  self.registration.showNotification(title, {
    body,
    icon : '/logo.png',
    data : payload.data,
  });
});
