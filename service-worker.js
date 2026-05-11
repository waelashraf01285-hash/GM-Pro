// ============================================================
// GM Pro Service Worker - v20 (Persistent Alarm Edition)
// المنبه يعمل حتى لو التطبيق حُذف من الخلفية تماماً
// ============================================================
const CACHE_VERSION = 'gm-pro-v20';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './data.js',
    './gym-engine.js',
    './manifest.json',
    './icons/icon-192.png',
    './icons/icon-512.png',
    'https://fonts.googleapis.com/css2?family=Cairo:wght@200..1000&display=swap'
];

// ===== Install =====
self.addEventListener('install', (event) => {
    console.log('[SW] Installing version:', CACHE_VERSION);
    event.waitUntil(
        caches.open(CACHE_VERSION)
            .then((cache) => cache.addAll(ASSETS_TO_CACHE))
            .then(() => self.skipWaiting())
    );
});

// ===== Activate =====
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating version:', CACHE_VERSION);
    event.waitUntil(
        caches.keys().then((cacheNames) =>
            Promise.all(
                cacheNames.filter((n) => n !== CACHE_VERSION).map((n) => caches.delete(n))
            )
        )
        .then(() => self.clients.claim())
        .then(() => {
            startAlarmLoop();
            return self.clients.matchAll({ type: 'window' }).then((clients) =>
                clients.forEach((c) => c.postMessage({ type: 'SW_UPDATED', version: CACHE_VERSION }))
            );
        })
    );
});

// ===== Fetch =====
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request)
                .then((res) => { caches.open(CACHE_VERSION).then((c) => c.put(event.request, res.clone())); return res; })
                .catch(() => caches.match('./index.html'))
        );
        return;
    }
    event.respondWith(
        fetch(event.request)
            .then((res) => {
                if (res && res.status === 200) caches.open(CACHE_VERSION).then((c) => c.put(event.request, res.clone()));
                return res;
            })
            .catch(() => caches.match(event.request).then((cached) => cached || (event.request.mode === 'navigate' ? caches.match('./index.html') : undefined)))
    );
});

// ===== Notification Click =====
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
            for (const c of list) { if (c.url && 'focus' in c) return c.focus(); }
            if (clients.openWindow) return clients.openWindow('./');
        })
    );
});

// ===== Server Push =====
self.addEventListener('push', (event) => {
    let data = { title: '⏰ وقت الدواء!', body: 'حان وقت الدواء', tag: 'medicine' };
    try { if (event.data) data = event.data.json(); } catch (e) {}
    event.waitUntil(
        self.registration.showNotification(data.title, {
            body: data.body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png',
            tag: data.tag || 'medicine-alarm', requireInteraction: true,
            vibrate: [200, 100, 200, 100, 400, 100, 400],
            actions: [{ action: 'open', title: '✅ فتح التطبيق' }, { action: 'dismiss', title: '✖ إغلاق' }],
            data: data.data || {}
        })
    );
});

// ================================================================
// ===== PERSISTENT ALARM SYSTEM — IndexedDB =====
// يحفظ في IndexedDB — يبقى حتى بعد إعادة تشغيل الـ SW
// ================================================================

function openDB() {
    return new Promise((resolve, reject) => {
        const req = self.indexedDB.open('gm-alarms', 2);
        req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('alarms')) db.createObjectStore('alarms', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('meta'))   db.createObjectStore('meta',   { keyPath: 'key' });
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror   = (e) => reject(e.target.error);
    });
}

async function dbOp(storeName, mode, fn) {
    const db = await openDB();
    const tx = db.transaction(storeName, mode);
    return new Promise((res, rej) => {
        const req = fn(tx.objectStore(storeName));
        req.onsuccess = () => res(req.result);
        req.onerror   = () => rej(req.error);
    });
}

async function saveAlarmsToDB(alarms) {
    try {
        const db = await openDB();
        const tx = db.transaction('alarms', 'readwrite');
        const store = tx.objectStore('alarms');
        await new Promise((res, rej) => { const r = store.clear(); r.onsuccess = res; r.onerror = rej; });
        for (const alarm of alarms) {
            await new Promise((res, rej) => { const r = store.put(alarm); r.onsuccess = res; r.onerror = rej; });
        }
        console.log('[SW Alarm] Saved', alarms.length, 'alarms to IndexedDB');
    } catch (e) { console.error('[SW Alarm] DB save error:', e); }
}

async function loadAlarmsFromDB() {
    try {
        return await dbOp('alarms', 'readonly', (store) => store.getAll()) || [];
    } catch (e) { return []; }
}

async function saveMeta(key, value) {
    try { await dbOp('meta', 'readwrite', (store) => store.put({ key, value })); } catch (e) {}
}

async function loadMeta(key) {
    try { const r = await dbOp('meta', 'readonly', (store) => store.get(key)); return r?.value ?? null; } catch (e) { return null; }
}

// ===== Message from app =====
self.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || !msg.type) return;

    if (msg.type === 'SYNC_ALARMS') {
        const alarms = (msg.alarms || []).map(a => ({ ...a, fired: false }));
        saveAlarmsToDB(alarms);
        console.log('[SW Alarm] Synced', alarms.length, 'alarms');
    }
    if (msg.type === 'SET_FASTING_ALARM') {
        saveMeta('fasting', { endTime: msg.endTime });
        console.log('[SW Alarm] Fasting alarm set:', msg.endTime);
    }
    if (msg.type === 'CLEAR_FASTING_ALARM') {
        saveMeta('fasting', null);
    }
    if (msg.type === 'PING') {
        event.source?.postMessage({ type: 'PONG' });
    }
});

// ===== Core Alarm Checker =====
let _lastFiredMinute = '';

async function checkAlarms() {
    const now     = new Date();
    const hr      = now.getHours().toString().padStart(2, '0');
    const min     = now.getMinutes().toString().padStart(2, '0');
    const timeStr = `${hr}:${min}`;

    // Load from persistent IndexedDB
    const alarms = await loadAlarmsFromDB();

    for (const alarm of alarms) {
        if (alarm.time === timeStr && _lastFiredMinute !== timeStr) {
            try {
                await self.registration.showNotification('⏰ وقت الدواء!', {
                    body: `💊 حان وقت تناول: ${alarm.title}`,
                    icon: '/icons/icon-192.png',
                    badge: '/icons/icon-192.png',
                    tag: `med-${alarm.id}-${timeStr}`,
                    requireInteraction: true,
                    vibrate: [300, 100, 300, 100, 600, 100, 600],
                    actions: [
                        { action: 'open',    title: '✅ فتح التطبيق' },
                        { action: 'dismiss', title: '✖ إغلاق' }
                    ]
                });
                console.log('[SW Alarm] ✅ Fired alarm for:', alarm.title, '@', timeStr);
            } catch (e) { console.error('[SW Alarm] Error:', e); }

            const clientList = await self.clients.matchAll({ type: 'window' });
            clientList.forEach(c => c.postMessage({ type: 'MEDICINE_ALARM', name: alarm.title, time: timeStr }));
        }
    }

    if (alarms.some(a => a.time === timeStr)) _lastFiredMinute = timeStr;

    // Fasting alarm
    const fa = await loadMeta('fasting');
    if (fa?.endTime) {
        const endTime = new Date(fa.endTime);
        if (now >= endTime) {
            await saveMeta('fasting', null);
            try {
                await self.registration.showNotification('🎉 انتهى وقت الصيام!', {
                    body: '✅ مبروك! اكتمل صيامك. حان وقت الإفطار!',
                    icon: '/icons/icon-192.png', badge: '/icons/icon-192.png',
                    tag: 'fasting-complete', requireInteraction: true,
                    vibrate: [200, 100, 200, 100, 400, 200, 400, 200, 800],
                    actions: [{ action: 'open', title: '🎉 فتح التطبيق' }]
                });
            } catch (e) {}
            const cl = await self.clients.matchAll({ type: 'window' });
            cl.forEach(c => c.postMessage({ type: 'FASTING_COMPLETE' }));
        }
    }
}

// ===== Start Loop =====
let _loopStarted = false;
function startAlarmLoop() {
    if (_loopStarted) return;
    _loopStarted = true;
    setInterval(() => checkAlarms().catch(() => {}), 30000);
    checkAlarms().catch(() => {});
    console.log('[SW Alarm] Persistent alarm loop started (IndexedDB)');
}

startAlarmLoop();
