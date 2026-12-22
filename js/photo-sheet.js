/* =========================================================================
   MODULE: RESİMLİ SINIF LİSTESİ (ortak şablon)
   -------------------------------------------------------------------------
   Hem yönetici paneli (index.html) hem öğretmen paneli (ogretmen.html)
   aynı çıktıyı üretsin diye tek yerde durur. Düz JavaScript; React'e ya da
   panel değişkenlerine bağımlı DEĞİLDİR.

   PhotoSheet.build({ classes, school, dateStr, title })
     classes : [{ name, teacher, students: [{ fullName, studentNo, gender, photo, sd }]  (sd = sürekli devamsız) }]
               photo = data: adresi ya da '' (resim yoksa baş harfli kutu)
     school  : { logo, kurum, okul, altBaslik, mudur }
   -> { html, title }  (Helpers.printHTML / iframe ile yazdırılır)

   Yerleşim: A4 dikey, sayfa başına 6 sütun x 5 satır = 30 öğrenci.
   30'dan kalabalık şubeler ikinci sayfaya taşar; imza alanı son sayfadadır.
   ========================================================================= */
const PhotoSheet = (function () {
  const PER_PAGE = 30;
  const esc = v => String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const CSS = `
    @page{size:A4 portrait;margin:0;}
    *{box-sizing:border-box;}
    html,body{margin:0;padding:0;}
    body{font-family:'Inter',system-ui,-apple-system,'Segoe UI',Arial,sans-serif;color:#1C2B33;background:#fff;
      -webkit-print-color-adjust:exact;print-color-adjust:exact;}
    .pg{width:210mm;height:296mm;padding:9mm 10mm 8mm;position:relative;overflow:hidden;page-break-after:always;break-after:page;}
    .pg:last-child{page-break-after:auto;break-after:auto;}
    .hd{display:flex;align-items:center;gap:10px;padding-bottom:5px;border-bottom:2px solid #1F3A2E;}
    .hd-logo{width:15mm;height:15mm;object-fit:contain;flex:none;}
    .hd-blank{width:15mm;flex:none;}
    .hd-tx{flex:1;text-align:center;min-width:0;}
    .hd-kurum{font-size:7.5pt;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5B6B70;}
    .hd-okul{margin-top:1px;font-size:10.5pt;font-weight:800;color:#1C2B33;}
    .hd-doc{margin-top:2px;font-family:'Lora',Georgia,serif;font-size:12.5pt;font-weight:700;color:#1F3A2E;}
    .hd-cls{flex:none;text-align:center;border:1.5pt solid #1F3A2E;border-radius:6px;padding:3px 10px;min-width:20mm;}
    .hd-cls .l{display:block;font-size:6pt;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#5B6B70;}
    .hd-cls .v{display:block;font-size:12pt;font-weight:800;color:#1F3A2E;white-space:nowrap;}
    .rule{height:1px;background:#C9A24B;margin:2px 0 0;}
    .meta{display:flex;justify-content:space-between;gap:8px;margin:5px 0 6px;font-size:8pt;}
    .meta b{color:#5B6B70;font-weight:700;margin-right:3px;}
    .grid{display:grid;grid-template-columns:repeat(6,1fr);gap:3mm 2.6mm;}
    .card{border:.5pt solid #D9D2C0;border-radius:2mm;overflow:hidden;background:#fff;height:43mm;display:flex;flex-direction:column;}
    .ph{position:relative;height:32mm;background:#F6F2E8;flex:none;}
    .ph img{width:100%;height:100%;object-fit:cover;display:block;}
    .ph .ini{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:17pt;font-weight:800;color:#fff;}
    .ini.e{background:#5B8FA8;}.ini.k{background:#C9707F;}
    .ph .n{position:absolute;left:1.2mm;top:1.2mm;min-width:5mm;height:5mm;padding:0 1mm;border-radius:2.5mm;background:#1F3A2E;
      color:#fff;font-size:6.5pt;font-weight:800;display:flex;align-items:center;justify-content:center;}
    .tx{flex:1;padding:1.2mm 1.4mm 1mm;text-align:center;display:flex;flex-direction:column;justify-content:center;min-height:0;}
    .nm{font-size:7pt;font-weight:800;line-height:1.15;color:#1C2B33;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
    .card.sd{border-color:#B42318;}
    .card.sd .ph img,.card.sd .ph .ini{opacity:.45;filter:grayscale(1);}
    .card.sd .nm{color:#8A8F94;}
    .sdm{position:absolute;right:1.2mm;top:1.2mm;height:5mm;padding:0 1.4mm;border-radius:1.2mm;background:#B42318;color:#fff;
      font-size:6.5pt;font-weight:800;display:flex;align-items:center;}
    .sd-foot{position:absolute;left:10mm;right:10mm;bottom:24mm;font-size:7pt;color:#5B6B70;font-weight:600;}
    .no{margin-top:.6mm;font-size:6.3pt;font-weight:700;color:#5B6B70;}
    .sign{position:absolute;left:10mm;right:10mm;bottom:13mm;display:flex;justify-content:space-around;font-size:8.5pt;text-align:center;}
    .sign .line{display:block;width:48mm;border-top:.8pt solid #1C2B33;margin:0 auto 3px;}
    .ft{position:absolute;left:10mm;right:10mm;bottom:6mm;display:flex;justify-content:space-between;font-size:6.8pt;color:#5B6B70;
      border-top:.5pt solid #D9D2C0;padding-top:2px;}
  `;

  const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2)
    .map(w => w.charAt(0).toLocaleUpperCase('tr-TR')).join('');

  function card(st, idx) {
    const g = (st.gender === 'Kız') ? 'k' : 'e';
    const inner = st.photo
      ? `<img src="${esc(st.photo)}" alt="">`
      : `<div class="ini ${g}">${esc(initials(st.fullName))}</div>`;
    return `<div class="card${st.sd ? ' sd' : ''}"><div class="ph">${inner}<span class="n">${idx}</span>${st.sd ? '<span class="sdm">SD</span>' : ''}</div>
      <div class="tx"><div class="nm">${esc(st.fullName)}</div><div class="no">No: ${esc(st.studentNo || '—')}</div></div></div>`;
  }

  function classPages(cls, school, dateStr) {
    const list = cls.students || [];
    const total = list.length;
    const kiz = list.filter(s => s.gender === 'Kız').length;
    const sd = list.filter(s => s.sd).length;
    const pages = Math.max(1, Math.ceil(total / PER_PAGE));
    const logo = typeof school.logo === 'string' && /^(data:image\/|https?:)/.test(school.logo) ? school.logo : '';
    let out = '';
    for (let p = 0; p < pages; p++) {
      const chunk = list.slice(p * PER_PAGE, (p + 1) * PER_PAGE);
      const last = p === pages - 1;
      out += `<section class="pg">
        <header class="hd">
          ${logo ? `<img class="hd-logo" src="${esc(logo)}" alt="">` : '<span class="hd-blank"></span>'}
          <div class="hd-tx">
            ${school.kurum ? `<div class="hd-kurum">${esc(school.kurum)}</div>` : ''}
            ${school.okul ? `<div class="hd-okul">${esc(school.okul)}</div>` : ''}
            <div class="hd-doc">Resimli Sınıf Listesi${school.altBaslik ? ' · ' + esc(school.altBaslik) : ''}</div>
          </div>
          <div class="hd-cls"><span class="l">Şube</span><span class="v">${esc(cls.name)}</span></div>
        </header>
        <div class="rule"></div>
        <div class="meta">
          <span><b>Sınıf Öğretmeni:</b>${esc(cls.teacher || '—')}</span>
          <span><b>Mevcut:</b>${total} (${kiz} kız / ${total - kiz} erkek)${sd ? ` · <b>SD:</b>${sd} · <b>Fiilî:</b>${total - sd}` : ''}</span>
          <span><b>Tarih:</b>${esc(dateStr)}</span>
        </div>
        <div class="grid">${chunk.map((s, i) => card(s, p * PER_PAGE + i + 1)).join('')
          || '<p style="grid-column:1/-1;text-align:center;padding:30px;font-weight:700;">Bu şubede öğrenci bulunmuyor.</p>'}</div>
        ${last ? `<div class="sign">
          <div><span class="line"></span><b>${esc(cls.teacher || '')}</b><br>Sınıf Öğretmeni</div>
          <div><span class="line"></span><b>${esc(school.mudur || '')}</b>${school.mudur ? '' : '&nbsp;'}<br>Okul Müdürü</div></div>` : ''}
        <footer class="ft"><span>${esc(school.okul ? school.okul + ' — ' : '')}${esc(cls.name)}</span><span>Sayfa ${p + 1} / ${pages}</span></footer>
      </section>`;
    }
    return out;
  }

  function build(opts) {
    const dateStr = opts.dateStr || new Date().toLocaleDateString('tr-TR');
    const school = opts.school || {};
    const title = opts.title || DosyaAdi.yap('Resimli Öğrenci Listesi');
    const body = (opts.classes || []).map(c => classPages(c, school, dateStr)).join('');
    const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(title)}</title>
      <style>${CSS}</style></head><body>${body}</body></html>`;
    return { html, title };
  }

  /* Bir resim adresini (imzalı bağlantı vb.) data: adresine çevirir; yazdırma
     başlamadan resimlerin yüklenmiş olmasını garanti eder. Hata olursa ''. */
  async function toDataURL(url) {
    try {
      const r = await fetch(url);
      if (!r.ok) return '';
      const b = await r.blob();
      return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(''); fr.readAsDataURL(b); });
    } catch (e) { return ''; }
  }

  /* Görünmez çerçeveden yazdırır (açılır pencere engeline takılmaz). */
  function print(html, title) {
    const eski = document.getElementById('resimli-yazdirma');
    if (eski) { try { eski.remove(); } catch (e) {} }
    const f = document.createElement('iframe');
    f.id = 'resimli-yazdirma';
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0;pointer-events:none;visibility:hidden;';
    document.body.appendChild(f);
    const temizle = () => setTimeout(() => { try { f.remove(); } catch (e) {} }, 2000);
    DosyaAdi.baslikAyarla(title);
    f.onload = () => {
      try {
        const w = f.contentWindow;
        if (title) { try { w.document.title = title; } catch (e) {} }
        const imgs = Array.from(w.document.images);
        Promise.all(imgs.map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })))
          .then(() => setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} temizle(); }, 350));
      } catch (e) { temizle(); }
    };
    f.srcdoc = html;
  }

  return { build, toDataURL, print };
})();

/* =========================================================================
   DOSYA ADLARI (ortak — yönetici ve öğretmen paneli)
   -------------------------------------------------------------------------
   İndirilen Excel'ler ve "PDF olarak kaydet" önerisi neyi indirdiğinizi
   söylesin: "1-C Sınıfı Resimli Öğrenci Listesi - 20.10.2026.pdf" gibi.

   DosyaAdi.yap('1-C Sınıfı Öğrenci Listesi')      -> '1-C Sınıfı Öğrenci Listesi - 20.10.2026'
   DosyaAdi.sinif('1/C')                           -> '1-C Sınıfı'
   DosyaAdi.baslikAyarla(ad)                       -> yazdırma süresince ana sayfa başlığını
                                                     da ad yapar (Chrome, çerçeveden yazdırırken
                                                     dosya adını ANA sayfanın başlığından alır).
   ========================================================================= */
const DosyaAdi = (function () {
  const temiz = s => String(s == null ? '' : s)
    .replace(/[\\/:*?"<>|]+/g, '-')     // dosya adında kullanılamayan karakterler
    .replace(/\s+/g, ' ')
    .replace(/-{2,}/g, '-')
    .trim();
  const tarih = () => new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  function yap(ad, tarihsiz) {
    const t = temiz(ad) || 'Liste';
    return tarihsiz ? t : t + ' - ' + tarih();
  }
  function sinif(ad) {
    const s = temiz(String(ad || '').replace(/[\\/]/g, '-'));
    return s ? s + ' Sınıfı' : 'Sınıf';
  }
  let eskiBaslik = null, geriAl = null;
  function baslikAyarla(ad) {
    if (!ad) return;
    try {
      if (eskiBaslik === null) eskiBaslik = document.title;
      document.title = ad;
      const birak = () => {
        if (eskiBaslik !== null) { document.title = eskiBaslik; eskiBaslik = null; }
        window.removeEventListener('afterprint', birak);
        clearTimeout(geriAl);
      };
      window.removeEventListener('afterprint', birak);
      window.addEventListener('afterprint', birak);
      clearTimeout(geriAl);
      geriAl = setTimeout(birak, 120000);   // afterprint gelmezse (bazı mobil tarayıcılar) 2 dk sonra
    } catch (e) {}
  }
  return { yap, sinif, baslikAyarla, temiz };
})();
