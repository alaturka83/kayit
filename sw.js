/* ============================================================
   SERVICE WORKER — "Ana ekrana ekle" (PWA)
   ------------------------------------------------------------
   TEK service worker, İKİ panel:
     • ogretmen.html — sınıf öğretmeni paneli
     • index.html    — yönetici paneli

   Neden tek dosya? Bir tarayıcı, bir kapsam (scope) için yalnızca
   TEK service worker çalıştırır. İki ayrı dosya kaydedilseydi
   biri diğerini devre dışı bırakır, panellerden biri bildirim ve
   çevrimdışı desteğini kaybederdi. İkisi de bu dosyayı kaydeder.

   Strateji: "önce ağ, olmazsa önbellek". Sunucuya yeni sürüm
   yüklendiğinde kullanıcı HER ZAMAN yenisini alır; önbellek
   yalnızca internet yokken devreye girer.

   Öğrenci verileri BURADA ÖNBELLEKLENMEZ; her açılışta Supabase'ten
   tazesi çekilir (Supabase istekleri farklı alan adında olduğu için
   bu dosyaya hiç uğramaz).
============================================================ */
const ONBELLEK = 'okul-kayit-v40';

/* Kurulumda saklanan asgari kabuk. css/js dosyaları burada YOK:
   onlar adreslerinde "?v=12" gibi sürüm işareti taşıdığı için
   ziyaret edildikçe aşağıdaki fetch kuralıyla kendiliğinden
   önbelleğe alınır ve sürüm değişince eskisi devre dışı kalır. */
const KABUK = [
  './index.html',
  './ogretmen.html',
  './manifest.json',
  './manifest-yonetici.json',
  './icon-192.png',
  './icon-512.png'
];

/* Bir dosya sunucuda yoksa KURULUMUN TAMAMI çökmesin diye
   tek tek eklenir (cache.addAll hepsini birden iptal ederdi). */
/* Vercel "ogretmen.html" adresini "/ogretmen" adresine yönlendirir. Yönlendirilmiş
   yanıt olduğu gibi saklanırsa tarayıcı onu sayfa olarak kabul etmez ve bağlantı
   yokken ERR_FAILED verir; bu yüzden içeriği yeni bir yanıta kopyalanıp saklanır. */
function kabukEkle(c, u) {
  return fetch(u, { cache: 'reload' }).then(r => {
    if (!r.ok) throw new Error('alınamadı: ' + u);
    return r.blob().then(b => c.put(u, new Response(b, { status: 200, headers: { 'Content-Type': r.headers.get('Content-Type') || '' } })));
  });
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(ONBELLEK)
      .then(c => Promise.all(KABUK.map(u => kabukEkle(c, u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(adlar => Promise.all(adlar.filter(a => a.indexOf('okul-kayit-') === 0 && a !== ONBELLEK).map(a => caches.delete(a))))
      .then(() => self.clients.claim())
  );
});

/* Bağlantı yokken hangi kabuk gösterilecek? İstenen adres öğretmen
   paneliyse öğretmen kabuğu, değilse yönetici kabuğu. Eskiden her
   durumda ogretmen.html dönüyordu; yönetici paneli çevrimdışıyken
   yanlış sayfayı açıyordu. */
function kabukSec(url) {
  return url.pathname.indexOf('ogretmen') !== -1 ? './ogretmen.html' : './index.html';
}

self.addEventListener('fetch', e => {
  const istek = e.request;
  if (istek.method !== 'GET') return;
  const url = new URL(istek.url);
  if (url.origin !== self.location.origin) return;   // Supabase/CDN istekleri karışmadan geçer

  e.respondWith(
    fetch(istek)
      .then(cevap => {
        if (cevap && cevap.ok) {
          const kopya = cevap.clone();
          caches.open(ONBELLEK).then(c => c.put(istek, kopya)).catch(() => {});
        }
        return cevap;
      })
      .catch(() =>
        /* ignoreSearch: "styles.css?v=12" istendiğinde önbellekteki
           "styles.css?v=11" kaydı da kabul edilir; çevrimdışıyken
           çıplak sayfa yerine son çalışan görünüm gelir. */
        caches.match(istek, { ignoreSearch: true })
          .then(c => c || caches.match(kabukSec(url)))
      )
  );
});

/* ============================================================
   BİLDİRİME DOKUNMA
   Bildirime dokunulunca açık sekme öne getirilir; yoksa panel açılır.
   (Bildirimin kendisi sayfadan reg.showNotification ile gösterilir —
   Android'de sayfa içinden new Notification() çalışmaz.)
============================================================ */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const istenen = (e.notification.data && e.notification.data.url) || './ogretmen.html';
  const hedef = istenen.indexOf('ogretmen') !== -1 ? './ogretmen.html' : './index.html';   /* alt klasörde de doğru sayfa */
  const anahtar = hedef.indexOf('ogretmen') !== -1 ? 'ogretmen.html' : 'index.html';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) {
        if (c.url.indexOf(anahtar) !== -1 && 'focus' in c) return c.focus();
      }
      return self.clients.openWindow(hedef);
    })
  );
});

/* ============================================================
   PUSH — UYGULAMA KAPALIYKEN GELEN BİLDİRİM
   Sunucudaki "cevap-bildir" Edge Function'ı buraya bildirim yollar.
   Panel kapalı olsa bile tarayıcı bu service worker'ı uyandırır.
============================================================ */
self.addEventListener('push', e => {
  let veri = { title: 'İdareden cevap geldi', body: 'Mesajınıza cevap yazıldı.', url: './ogretmen.html' };
  try { if (e.data) veri = Object.assign(veri, e.data.json()); }
  catch (err) { try { veri.body = e.data.text(); } catch (err2) {} }

  e.waitUntil(self.registration.showNotification(veri.title, {
    body: veri.body,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: 'ogretmen-cevap',
    renotify: true,
    data: { url: veri.url }
  }));
});
