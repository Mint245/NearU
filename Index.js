// NearU Cloud Functions: ส่ง Push Notification เมื่อมีการเตือน/สติกเกอร์/แนะนำหนังเพลง/ขอให้ปลอบ
const { onValueCreated, onValueUpdated, onValueWritten } = require('firebase-functions/v2/database');
const { initializeApp } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const { getMessaging } = require('firebase-admin/messaging');

initializeApp();
const OPTS = { instance: 'nearu-e5504-default-rtdb', region: 'asia-southeast1' };
const DEFAULT_NAMES = { girl: 'Mmm 💜', dog: 'Puppy 💚' };
const other = role => (role === 'girl' ? 'dog' : 'girl');

async function nameOf(room, role) {
  const s = await getDatabase().ref(`rooms/${room}/${role}/name`).get();
  return s.val() || DEFAULT_NAMES[role] || 'แฟน';
}

async function notify(room, toRole, title, body, tag) {
  if (!['girl', 'dog'].includes(toRole)) return;
  const ref = getDatabase().ref(`rooms/${room}/pushTokens/${toRole}`);
  const tokens = Object.entries((await ref.get()).val() || {});
  if (!tokens.length) return;
  const messages = tokens.map(([, t]) => {
    const base = t.url || '';
    const webpush = { notification: { title, body, tag: tag || 'nearu', icon: base ? new URL('icon-192.png', base).href : undefined } };
    if (/^https:\/\//.test(base)) webpush.fcmOptions = { link: base };
    if (!webpush.notification.icon) delete webpush.notification.icon;
    return { token: t.token, webpush };
  });
  const res = await getMessaging().sendEach(messages);
  // ลบ token ที่ใช้ไม่ได้แล้ว
  await Promise.all(res.responses.map((r, i) => {
    const code = r.error && r.error.code;
    if (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token') {
      return ref.child(tokens[i][0]).remove();
    }
    return null;
  }));
}

// 🔔 แฟนส่งเตือน (อาบน้ำ กินข้าว กินยา ...)
exports.onNudge = onValueCreated({ ...OPTS, ref: '/rooms/{room}/nudges/{id}' }, async e => {
  const n = e.data.val() || {};
  const from = await nameOf(e.params.room, n.from);
  return notify(e.params.room, other(n.from), `🔔 ${from} เตือน`, `${n.emoji || '🔔'} ${n.text || ''}`, 'nudge');
});

// ✅ แฟนกดรับทราบ
exports.onNudgeAck = onValueUpdated({ ...OPTS, ref: '/rooms/{room}/nudges/{id}' }, async e => {
  const before = e.data.before.val() || {}, after = e.data.after.val() || {};
  if (before.done || !after.done) return null;
  const who = await nameOf(e.params.room, other(after.from));
  return notify(e.params.room, after.from, `✅ ${who} รับทราบแล้ว`, `${after.emoji || '🔔'} ${after.text || ''}`, 'ack');
});

// 💕 สติกเกอร์
exports.onSticker = onValueWritten({ ...OPTS, ref: '/rooms/{room}/latestSticker' }, async e => {
  const s = e.data.after.val();
  if (!s || !s.senderRole) return null;
  const from = await nameOf(e.params.room, s.senderRole);
  return notify(e.params.room, other(s.senderRole), `${s.emoji || '💕'} ${from}`, s.text || 'ส่งสติกเกอร์มา', 'sticker');
});

// 🍿 แนะนำหนัง/ซีรีส์/เพลง/การ์ตูน
exports.onRecommend = onValueCreated({ ...OPTS, ref: '/rooms/{room}/watchlist/{id}' }, async e => {
  const r = e.data.val() || {};
  if (!r.byRole) return null;
  const from = await nameOf(e.params.room, r.byRole);
  return notify(e.params.room, other(r.byRole), `🍿 ${from} แนะนำให้`, `${r.title || ''}${r.platform ? ' · ' + r.platform : ''}`, 'rec');
});

// 🫂 ขอให้ปลอบ / อยากคุย
exports.onNeed = onValueWritten({ ...OPTS, ref: '/rooms/{room}/{role}/need' }, async e => {
  const role = e.params.role, need = e.data.after.val();
  if (!['girl', 'dog'].includes(role) || !need || need === e.data.before.val()) return null;
  const from = await nameOf(e.params.room, role);
  return notify(e.params.room, other(role), `💜 ${from}`, need, 'need');
});
