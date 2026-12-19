/* =====================================================================
 * publik.js — Halaman tanpa akun: Beranda, Produk, Demo, Pesan Aplikasi, Lacak Pesanan + Bayar,
 * Verifikasi Kwitansi (QR), Masuk (Google + username/sandi), kartu terkunci.
 * Semua halaman publik memakai SATU data: publik.katalog (di-cache server & klien).
 * ===================================================================== */
'use strict';
const KAT = () => Q('publik.katalog', {});
const ikonJenis = (j) => ({ 'clipboard-check': 'clipboard-check', wallet: 'wallet', book: 'book', pencil: 'pencil', graduation: 'graduation', building: 'building' }[j] || 'apps');
const NAMA_MODUL = { karya: 'Karya Portofolio', panduan: 'Panduan', helpdesk: 'Helpdesk', dashboard: 'Dashboard', perpustakaan: 'Perpustakaan Aplikasi', prompt: 'Master Prompt', skill: 'Skill Jenius',
  jenis: 'Jenis Aplikasi', pesanan: 'Pesanan Aplikasi', tagihan: 'Tagihan', crm: 'CRM Kontak', pengguna: 'Manajemen User', log: 'Log Aktivitas', pengaturan: 'Pengaturan', notifikasi: 'Notifikasi', 'pesanan-saya': 'Pesanan Saya', 'beranda-tamu': 'Beranda' };

function kartuProduk(p, jenis) {
  const j = jenis.find((x) => x.id_jenis === p.id_jenis) || {};
  return '<article class="kartu produk"><div class="cover' + (p.cover ? '' : ' kosong') + '">' + (p.cover ? '<img src="' + esc(p.cover) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="ikon-kotak">' + ik(ikonJenis(j.ikon)) + '</span>') + '</div>' +
    '<div class="badan"><div class="baris antara"><span class="tag">' + esc(j.nama_jenis || 'Aplikasi') + '</span>' + UI.badgeStatus(p.status) + '</div>' +
    '<h3 style="font-size:17px">' + esc(p.nama_app) + '</h3><p class="muted potong-2">' + esc(p.deskripsi || '') + '</p>' + (p.harga ? '<p class="tebal">' + esc(p.harga) + '</p>' : '') + '</div>' +
    '<div class="aksi"><button class="btn" data-detail="' + esc(p.id_app) + '">' + (p.url_demo ? 'Lihat Demo' : 'Detail') + '</button><a class="btn primer" href="#/pesan?app=' + encodeURIComponent(p.id_app) + '">Pesan</a></div></article>';
}
function detailProduk(p, jenis) {
  const j = jenis.find((x) => x.id_jenis === p.id_jenis) || {}, fitur = String(p.fitur || '').split(/\n+/).filter(Boolean);
  UI.modal({ judul: p.nama_app, kaki: '<button class="btn" data-tutup>Tutup</button>' + (p.url_demo ? '<a class="btn" href="' + esc(p.url_demo) + '" target="_blank" rel="noopener">' + ik('ext', 's') + 'Buka Demo</a>' : '') +
    '<a class="btn primer" href="#/pesan?app=' + encodeURIComponent(p.id_app) + '">Pesan aplikasi ini</a>',
    isi: '<div class="tumpuk-l">' + (p.cover ? '<div class="cover"><img src="' + esc(p.cover) + '" alt="" referrerpolicy="no-referrer"></div>' : '') + '<div class="baris"><span class="tag">' + esc(j.nama_jenis || '') + '</span>' + UI.badgeStatus(p.status) + (p.versi ? '<span class="tag">v' + esc(p.versi) + '</span>' : '') + '</div>' +
      '<p>' + esc(p.deskripsi || '') + '</p>' + (fitur.length ? '<div><div class="seksi-lbl">Fitur utama</div><ul style="margin:0;padding-left:20px;display:grid;gap:4px">' + fitur.map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul></div>' : '') +
      (p.akun_demo ? '<div><div class="seksi-lbl">Akun demo</div><div class="prompt-isi" style="max-height:none">' + esc(p.akun_demo) + '</div></div>' : '') + (p.harga ? '<div><div class="seksi-lbl">Harga</div><b>' + esc(p.harga) + '</b></div>' : '') + '</div>' });
}

/* ---------- BERANDA ---------- */
Router.daftar('beranda', { akses: 'publik', judul: 'Beranda', render(ctx) {
  return KAT().then((k) => {
    const s = k.statistik, st = k.setelan || {}, unggul = k.produk.filter((p) => String(p.unggulan) === 'ya').concat(k.produk.filter((p) => String(p.unggulan) !== 'ya')).slice(0, 3);
    const judul = esc(st.NAMA_PORTAL || 'Portal Arsip Digital Achmad Syarifudin').replace('Digital', '<u>Digital</u>');
    ctx.el.innerHTML =
      '<section class="hero"><div><span class="pil-kuning">Ekosistem Aset Digital Terpusat</span><h1>' + judul + '</h1><p class="tag-line">' + esc(st.TAGLINE || '') + '</p>' +
      '<div class="baris" style="margin-top:26px;gap:12px"><a class="btn primer besar" href="#/produk">Lihat Produk ' + ik('arrow-r', 's') + '</a><a class="btn besar" href="#/pesan">' + ik('pencil', 's') + 'Pesan Aplikasi</a></div></div>' +
      '<div class="mock" aria-hidden="true"><div class="mock-bar"><i style="background:#F87171"></i><i style="background:#FBBF24"></i><i style="background:#34D399"></i><span class="u">portal-arsip · aset digital</span></div>' +
      '<div class="mock-isi"><div class="mock-sb"><div class="on">' + ik('grid', 's') + 'Dashboard</div><div>' + ik('apps', 's') + 'Produk</div><div>' + ik('briefcase', 's') + 'Karya</div><div>' + ik('book', 's') + 'Panduan</div></div>' +
      '<div class="mock-kanan"><div class="baris antara"><b>Ringkasan Aset</b><span class="badge ok">Live</span></div><div class="grid g2"><div class="kartu rapat"><small class="muted">Aplikasi</small><div class="kpi"><span class="nilai" style="font-size:24px">' + s.aplikasi + '</span></div></div>' +
      '<div class="kartu rapat"><small class="muted">Master Prompt</small><div class="kpi"><span class="nilai" style="font-size:24px">' + s.prompt + '</span></div></div></div>' +
      (unggul[0] ? '<div class="kartu rapat baris"><span class="ikon-kotak" style="width:36px;height:36px">' + ik('zap', 's') + '</span><div style="min-width:0;flex:1"><b class="potong" style="display:block">' + esc(unggul[0].nama_app) + '</b><small class="muted">Diperbarui ' + relatif(unggul[0].updated_at) + '</small></div>' + UI.badgeStatus(unggul[0].status) + '</div>' : '') +
      '</div></div></div></section>' +
      '<section class="statistik">' + [['Total Aplikasi', s.aplikasi, 'apps'], ['Master Prompt', s.prompt, 'sparkles'], ['Skill Jenius', s.skill, 'brain'], ['Karya', s.karya, 'briefcase']].map((x) =>
        '<div class="kartu kpi"><div class="atas"><span class="lbl">' + x[0] + '</span><span class="ikon-kotak">' + ik(x[2]) + '</span></div><span class="nilai">' + x[1] + '</span></div>').join('') + '</section>' +
      '<section class="seksi"><div class="seksi-h"><div><h2>Produk Unggulan</h2><p>Aplikasi siap pakai, prompt terkurasi, dan sistem web modular.</p></div><a class="btn polos" href="#/produk" style="color:#7A5A00">Lihat semua katalog ' + ik('chev-r', 's') + '</a></div>' +
      (unggul.length ? '<div class="grid g3">' + unggul.map((p) => kartuProduk(p, k.jenis)).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Katalog produk belum diisi.', 'apps') + '</div>') + '</section>' +
      (Sesi.me ? '' : '<section class="seksi"><div class="seksi-h"><div><h2>Modul Arsip Internal</h2><p>Ruang kerja khusus anggota terdaftar dan administrator.</p></div></div><div class="grid g3">' +
        [['Karya Portofolio', 'karya'], ['Panduan & SOP', 'panduan'], ['Helpdesk', 'helpdesk']].map((x) => '<a class="kartu terkunci" href="#/' + x[1] + '" style="text-decoration:none"><div class="samar"><i style="width:60%"></i><i></i><i style="width:80%"></i><i style="width:45%"></i></div>' +
          '<div class="isi"><span class="gembok">' + ik('lock', 's') + '</span><h3>' + x[0] + '</h3><span class="muted kecil">Masuk untuk mengakses</span></div></a>').join('') + '</div></section>');
    ctx.on('click', '[data-detail]', (e, b) => { const p = k.produk.find((x) => x.id_app === b.dataset.detail); if (p) detailProduk(p, k.jenis); });
  });
} });

/* ---------- PRODUK ---------- */
Router.daftar('produk', { akses: 'publik', judul: 'Produk', render(ctx) {
  return KAT().then((k) => {
    const st = ctx.st; st.jenis = ctx.q.jenis || st.jenis || '';
    const gambar = () => {
      const q = String(st.cari || '').toLowerCase(), daftar = k.produk.filter((p) => (!st.jenis || p.id_jenis === st.jenis) && (!q || (p.nama_app + ' ' + p.deskripsi + ' ' + p.fitur).toLowerCase().indexOf(q) >= 0));
      $('#gridProduk', ctx.el).innerHTML = daftar.length ? daftar.map((p) => kartuProduk(p, k.jenis)).join('') : '<div class="kartu" style="grid-column:1/-1">' + UI.kosong('Tidak ada produk yang cocok.', 'search') + '</div>';
      $$('[data-jenis]', ctx.el).forEach((c) => c.classList.toggle('aktif', c.dataset.jenis === st.jenis));
    };
    ctx.el.innerHTML = '<div class="hal-h"><div><h1>Katalog Produk</h1><p>' + k.produk.length + ' aplikasi siap dipesan, dikelompokkan per kategori.</p></div><label class="cari" style="max-width:320px">' + ik('search') + '<input class="inp" id="cariProduk" placeholder="Cari aplikasi…" value="' + esc(st.cari || '') + '"></label></div>' +
      '<div class="pil-grid" style="margin-bottom:20px"><button class="chip" data-jenis="">Semua</button>' + k.jenis.map((j) => '<button class="chip" data-jenis="' + esc(j.id_jenis) + '">' + esc(j.nama_jenis) + '</button>').join('') + '</div><div class="grid g3" id="gridProduk"></div>';
    gambar();
    ctx.on('click', '[data-jenis]', (e, b) => { st.jenis = b.dataset.jenis; gambar(); });
    ctx.on('input', '#cariProduk', debounce((e) => { st.cari = e.target.value; gambar(); }, 120));
    ctx.on('click', '[data-detail]', (e, b) => { const p = k.produk.find((x) => x.id_app === b.dataset.detail); if (p) detailProduk(p, k.jenis); });
  });
} });

/* ---------- DEMO ---------- */
Router.daftar('demo', { akses: 'publik', judul: 'Demo Aplikasi', render(ctx) {
  return KAT().then((k) => {
    const demo = k.produk.filter((p) => p.url_demo);
    ctx.el.innerHTML = '<div class="hal-h"><div><h1>Demo Aplikasi</h1><p>Coba langsung aplikasinya. Gunakan akun demo bila tersedia.</p></div></div>' + (demo.length ? '<div class="grid g2">' + demo.map((p) => {
      const j = k.jenis.find((x) => x.id_jenis === p.id_jenis) || {}, fitur = String(p.fitur || '').split(/\n+/).filter(Boolean).slice(0, 4);
      return '<article class="kartu tumpuk"><div class="baris"><span class="ikon-kotak">' + ik(ikonJenis(j.ikon)) + '</span><div style="flex:1;min-width:0"><h3>' + esc(p.nama_app) + '</h3><small class="muted">' + esc(j.nama_jenis || '') + '</small></div>' + UI.badgeStatus(p.status) + '</div>' +
        '<p class="muted">' + esc(p.deskripsi || '') + '</p>' + (fitur.length ? '<div class="pil-grid">' + fitur.map((f) => '<span class="tag">' + ik('check', 's') + ' ' + esc(f) + '</span>').join('') + '</div>' : '') +
        (p.akun_demo ? '<div class="baris antara" style="background:#F8F9FB;border:1px solid var(--garis);border-radius:10px;padding:10px 12px"><span class="mono kecil" style="white-space:pre-wrap">' + esc(p.akun_demo) + '</span><button class="btn kecil" data-salin="' + esc(p.akun_demo) + '">' + ik('copy', 's') + 'Salin</button></div>' : '') +
        '<div class="baris"><a class="btn primer" href="' + esc(p.url_demo) + '" target="_blank" rel="noopener">' + ik('ext', 's') + 'Buka Demo</a><a class="btn" href="#/pesan?app=' + encodeURIComponent(p.id_app) + '">Pesan</a></div></article>';
    }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Belum ada tautan demo.', 'play') + '</div>');
    ctx.on('click', '[data-salin]', (e, b) => salin(b.dataset.salin, 'Akun demo'));
  });
} });

/* ---------- PESAN APLIKASI ---------- */
Router.daftar('pesan', { akses: 'publik', judul: 'Pesan Aplikasi', render(ctx) {
  return KAT().then((k) => {
    const st = k.setelan || {}, app = k.produk.find((p) => p.id_app === ctx.q.app), me = Sesi.me || {};
    const teksWa = 'Halo, saya ingin memesan aplikasi' + (app ? ' ' + app.nama_app : '') + '.';
    const defs = [{ k: 'nama', label: 'Nama lengkap', wajib: true, ph: 'Nama Anda', ac: 'name' }, { k: 'instansi', label: 'Instansi / sekolah', ph: 'Mis. SD Negeri …', ac: 'organization' },
      { k: 'wa', label: 'Nomor WhatsApp', jenis: 'tel', ph: '0812xxxxxxx', bantu: 'Isi WhatsApp atau email (minimal salah satu).', ac: 'tel', inputmode: 'tel' }, { k: 'email', label: 'Email', jenis: 'email', ph: 'nama@contoh.com', ac: 'email' },
      { k: 'judul', label: 'Judul kebutuhan', wajib: true, lebar: true, ph: 'Mis. Sistem arsip surat & disposisi' }, { k: 'deskripsi', label: 'Deskripsi kebutuhan', wajib: true, lebar: true, jenis: 'textarea', baris: 5, ph: 'Ceritakan fitur, pengguna, dan tenggat yang diharapkan.' }];
    ctx.el.innerHTML = '<div class="hal-h"><div><h1>Pesan Aplikasi</h1><p>Isi formulir untuk mendapatkan Kode Pesanan yang bisa dilacak, atau hubungi langsung lewat WhatsApp/email.</p></div></div>' +
      '<div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);align-items:start" id="gridPesan"><form class="kartu tumpuk-l" id="fPesan" novalidate>' +
      Form.render(defs, { nama: me.nama || '', email: me.email || '', judul: app ? 'Pemesanan: ' + app.nama_app : '' }) +
      '<div class="honeypot" aria-hidden="true"><label>Situs<input name="situs" tabindex="-1" autocomplete="off"></label></div>' +
      '<div class="baris antara"><small class="muted">Maks. 3 pengajuan per kontak per jam.</small><button class="btn primer besar" type="submit">' + ik('send', 's') + 'Kirim Pesanan</button></div></form>' +
      '<aside class="tumpuk"><div class="kartu tumpuk"><h3>Hubungi langsung</h3><p class="muted">Lebih nyaman lewat chat? Tim kami membalas di jam kerja.</p>' +
      (st.WA_ADMIN ? '<a class="btn hijau penuh" href="' + waLink(st.WA_ADMIN, teksWa) + '" target="_blank" rel="noopener">' + ik('chat', 's') + 'WhatsApp ' + esc(st.WA_ADMIN) + '</a>' : '') +
      (st.EMAIL_ADMIN ? '<a class="btn penuh" href="mailto:' + esc(st.EMAIL_ADMIN) + '?subject=' + encodeURIComponent('Pemesanan aplikasi' + (app ? ' ' + app.nama_app : '')) + '">' + ik('mail', 's') + 'Kirim email</a>' : '') + '</div>' +
      '<div class="kartu tumpuk"><h3>Sudah punya kode?</h3><p class="muted">Cek status, tagihan, dan unggah bukti bayar.</p><a class="btn penuh" href="#/lacak">' + ik('search', 's') + 'Lacak Pesanan</a></div></aside></div>';
    if (window.innerWidth < 1024) $('#gridPesan', ctx.el).style.gridTemplateColumns = 'minmax(0,1fr)';
    ctx.on('submit', '#fPesan', (e) => {
      e.preventDefault(); const f = e.target, btn = $('button[type=submit]', f), d = Form.baca(f);
      d.situs = $('[name=situs]', f).value; btn.classList.add('sibuk');
      T('pesanan.ajukan', d).then((r) => {
        btn.classList.remove('sibuk'); sessionStorage.setItem('pad_lacak', JSON.stringify({ kode: r.kode, kontak: d.wa || d.email }));
        UI.modal({ judul: 'Pesanan terkirim 🎉', ukuran: 'sempit', kaki: '<button class="btn" data-tutup>Tutup</button><a class="btn primer" href="#/lacak?kode=' + encodeURIComponent(r.kode) + '">Lacak status</a>',
          isi: '<div class="tumpuk" style="text-align:center"><p>Simpan Kode Pesanan Anda:</p><div style="font-family:var(--f-judul);font-size:28px;font-weight:700;letter-spacing:.03em">' + esc(r.kode) + '</div>' +
            '<button class="btn" data-salin-kode>' + ik('copy', 's') + 'Salin kode</button><p class="muted kecil">Status bisa dicek dengan kode ini + kontak yang sama.</p></div>',
          siap: (m) => { $('[data-salin-kode]', m.el).onclick = () => salin(r.kode, 'Kode pesanan'); } });
        f.reset();
      }, (er) => { btn.classList.remove('sibuk'); Form.galat(f, er); });
    });
  });
} });

/* ---------- Komponen bayar: pilih tagihan → 1 bukti untuk banyak tagihan → kwitansi ---------- */
const Bayar = {
  html(tg, rekening) {
    if (!tg.length) return '<p class="muted">Belum ada tagihan untuk pesanan ini.</p>';
    const bisa = (t) => t.status === 'Belum Bayar' || t.status === 'Terlambat';
    return '<div class="bayar-box"><div>' + tg.map((t) => '<div class="tg-item">' + (bisa(t) ? '<input type="checkbox" class="cek" data-tg="' + esc(t.id_tagihan) + '" data-jml="' + t.jumlah + '" aria-label="Pilih ' + esc(t.nama_tagihan) + '">' : '<span style="width:18px"></span>') +
      '<div style="min-width:0"><b>' + esc(t.nama_tagihan) + '</b><div class="muted kecil">Jatuh tempo ' + tgl(t.jatuh_tempo) + (t.potongan ? ' · potongan ' + rupiah(t.potongan) : '') + '</div></div>' +
      '<div style="text-align:right"><b>' + rupiah(t.jumlah) + '</b><div>' + UI.badgeStatus(t.status) + (t.no_kwitansi ? ' <button class="btn polos kecil" data-kw="' + esc(t.grup_bayar) + '">' + ik('receipt', 's') + 'Kwitansi</button>' : '') + '</div></div></div>').join('') +
      '</div><div class="baris antara" style="border-top:1px solid var(--garis);padding-top:14px;margin-top:4px"><span>Dipilih: <b data-tot>Rp 0</b></span><button class="btn primer" data-bayar-btn disabled>' + ik('upload', 's') + 'Unggah bukti bayar</button></div>' +
      (rekening ? '<div class="kartu rapat" style="background:#FFFDF4;border-color:#FDE68A;margin-top:12px"><div class="seksi-lbl">Petunjuk pembayaran</div><div style="white-space:pre-wrap">' + esc(rekening) + '</div></div>' : '') + '</div>';
  },
  /* kirim(data, box) dan kwitansi(grup, box) — box = elemen .bayar-box yang diklik (mendukung banyak pesanan di satu halaman) */
  ikat(ctx, kirim, kwitansi) {
    const pilih = (box) => $$('[data-tg]:checked', box);
    ctx.on('change', '[data-tg]', (e, c) => { const box = c.closest('.bayar-box'), tot = pilih(box).reduce((s, x) => s + Number(x.dataset.jml), 0); $('[data-tot]', box).textContent = rupiah(tot); $('[data-bayar-btn]', box).disabled = !tot; });
    ctx.on('click', '[data-kw]', (e, b) => { b.classList.add('sibuk'); kwitansi(b.dataset.kw, b.closest('.bayar-box')).then((g) => { b.classList.remove('sibuk'); Kwitansi.cetak(g); }, (er) => { b.classList.remove('sibuk'); UI.galat(er); }); });
    ctx.on('click', '[data-bayar-btn]', (e, btn) => {
      const box = btn.closest('.bayar-box'), ids = pilih(box).map((c) => c.dataset.tg), tot = pilih(box).reduce((s, c) => s + Number(c.dataset.jml), 0);
      UI.modal({ judul: 'Unggah bukti pembayaran', tombol: 'Kirim bukti', isi: '<p class="muted" style="margin-bottom:14px">' + ids.length + ' tagihan · total <b>' + rupiah(tot) + '</b>. Satu bukti transfer berlaku untuk semua tagihan yang dipilih.</p>' +
        Form.render([{ k: 'jumlah', label: 'Jumlah ditransfer (Rp)', jenis: 'number', wajib: true, awal: tot, inputmode: 'numeric' }, { k: 'tanggal', label: 'Tanggal transfer', jenis: 'date', awal: hariIni() },
          { k: 'metode', label: 'Metode', jenis: 'select', opsi: ['Transfer Bank', 'E-Wallet', 'QRIS', 'Tunai'] }, { k: 'no_referensi', label: 'No. referensi (opsional)' }, { k: 'nama_pengirim', label: 'Nama pengirim', lebar: true },
          { k: 'bukti', label: 'Foto / PDF bukti transfer', jenis: 'berkas', wajib: true, lebar: true }]),
        ok: (m) => { const d = Form.baca(m.b), f = $('input[name=bukti]', m.b).files[0];
          if (!f) return Promise.reject(Object.assign(new Error('Unggah bukti transfer.'), { fields: { bukti: 'Wajib diunggah.' } }));
          return bacaBerkas(f).then((bukti) => kirim(Object.assign(d, { ids, bukti }), box)).then((r) => { UI.toast('Bukti terkirim. Menunggu verifikasi admin.', 'ok'); ctx.muatUlang(); return r; }); } });
    });
  }
};

/* ---------- LACAK PESANAN ---------- */
const LANGKAH = ['Menunggu Review', 'Diproses', 'Testing', 'Selesai'];
function langkahHtml(status) {
  const i = LANGKAH.indexOf(status);
  if (status === 'Dibatalkan') return '<div class="kartu rapat" style="background:var(--bahaya-bg);color:var(--bahaya);border-color:#FCA5A5">Pesanan ini dibatalkan.</div>';
  return '<div class="langkah">' + LANGKAH.map((l, n) => '<div class="' + (n <= i ? 'sudah' : '') + (n === i ? ' kini' : '') + '">' + l + '</div>').join('') + '</div>';
}
Router.daftar('lacak', { akses: 'publik', judul: 'Lacak Pesanan', render(ctx) {
  let simpan = {}; try { simpan = JSON.parse(sessionStorage.getItem('pad_lacak') || '{}'); } catch (e) { }
  const kode = ctx.q.kode || ctx.st.kode || simpan.kode || '', kontak = ctx.st.kontak || (simpan.kode === kode ? simpan.kontak : '') || '';
  ctx.el.innerHTML = '<div class="hal-h"><div><h1>Lacak Pesanan</h1><p>Masukkan Kode Pesanan dan WhatsApp/email yang dipakai saat memesan.</p></div></div>' +
    '<form class="kartu" id="fLacak" style="margin-bottom:20px"><div class="grid" style="grid-template-columns:1fr 1fr auto;align-items:end;gap:12px" id="gLacak">' +
    Form.medan({ k: 'kode', label: 'Kode Pesanan', ph: 'PSN-2026-0001' }, kode) + Form.medan({ k: 'kontak', label: 'WhatsApp atau email', ph: '0812… / nama@…' }, kontak) +
    '<button class="btn primer" style="height:42px" type="submit">' + ik('search', 's') + 'Cek status</button></div></form><div id="hasilLacak"></div>';
  if (window.innerWidth < 768) $('#gLacak', ctx.el).style.gridTemplateColumns = '1fr';
  let nomorCek = 0;
  const tampil = (kd, kt) => {
    const w = $('#hasilLacak', ctx.el); if (!kd || !kt) return Promise.resolve();
    const urut = ++nomorCek;                // jawaban lama tidak boleh menimpa pencarian terbaru
    w.innerHTML = '<div class="skel" style="height:260px"></div>';
    return Q('pesanan.cek', { kode: kd, kontak: kt }, { ttl: 5000 }).then((r) => {
      if (urut !== nomorCek || ctx.basi()) return;
      ctx.st.kode = kd; ctx.st.kontak = kt; sessionStorage.setItem('pad_lacak', JSON.stringify({ kode: kd, kontak: kt }));
      const p = r.pesanan;
      w.innerHTML = '<div class="grid" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);align-items:start" id="gHasil"><div class="tumpuk-l">' +
        '<div class="kartu tumpuk"><div class="baris antara"><div><div class="psn"><span class="kode" style="font-size:15px">' + esc(p.kode_pesanan) + '</span></div><h2 style="margin-top:4px">' + esc(p.judul_kebutuhan) + '</h2></div>' + UI.badgeStatus(p.status) + '</div>' +
        langkahHtml(p.status) + '<p class="muted">' + esc(p.nama_pemesan) + (p.instansi ? ' · ' + esc(p.instansi) : '') + ' · diajukan ' + tgl(p.created_at, true) + '</p></div>' +
        '<div class="kartu"><div class="kartu-h"><h3>Tagihan</h3></div>' + Bayar.html(r.tagihan, r.rekening) + '</div></div>' +
        '<div class="kartu"><div class="seksi-lbl">Riwayat</div><div class="lini">' + p.riwayat.slice().reverse().map((h) => '<div class="it"><div><b>' + esc(h.teks) + '</b><div class="muted kecil">' + tgl(h.t, true) + '</div></div></div>').join('') + '</div>' +
        (r.wa ? '<a class="btn hijau penuh" style="margin-top:12px" href="' + waLink(r.wa, 'Halo, saya ingin menanyakan pesanan ' + p.kode_pesanan) + '" target="_blank" rel="noopener">' + ik('chat', 's') + 'Tanya admin via WhatsApp</a>' : '') + '</div></div>';
      if (window.innerWidth < 1024) $('#gHasil', ctx.el).style.gridTemplateColumns = 'minmax(0,1fr)';
    }, (er) => { if (urut === nomorCek && !ctx.basi()) w.innerHTML = '<div class="kartu">' + UI.kosong(er.message, 'search') + '</div>'; });
  };
  Bayar.ikat(ctx, (d) => T('tagihan.kirimBukti', Object.assign(d, { kode: ctx.st.kode, kontak: ctx.st.kontak })), (grup) => Q('kwitansi.publik', { kode: ctx.st.kode, kontak: ctx.st.kontak, grup }));
  ctx.on('submit', '#fLacak', (e) => { e.preventDefault(); const d = Form.baca(e.target); tampil(d.kode.toUpperCase(), d.kontak); });
  return tampil(kode, kontak);
} });

/* ---------- VERIFIKASI KWITANSI (QR) ---------- */
Router.daftar('kwitansi', { akses: 'publik', judul: 'Verifikasi Kwitansi', render(ctx) {
  return Q('kwitansi.verify', { kode: ctx.param }).then((v) => {
    ctx.el.innerHTML = '<div style="max-width:520px;margin:20px auto" class="kartu tumpuk-l" ><div style="text-align:center" class="tumpuk"><span class="ikon-kotak besar ' + (v.valid ? 'hijau' : '') + '" style="margin:auto;' + (v.valid ? '' : 'background:var(--bahaya-bg);color:var(--bahaya)') + '">' + ik(v.valid ? 'shield' : 'alert') + '</span>' +
      '<h1 style="font-size:24px">' + (v.valid ? 'Kwitansi asli' : 'Kwitansi tidak valid') + '</h1><p class="muted">' + esc(v.valid ? 'Diterbitkan oleh ' + v.penerbit : v.pesan) + '</p></div>' +
      (v.valid ? '<table class="tabel"><tbody>' + [['Nomor', v.no_kwitansi], ['Atas nama', v.nama], ['Kode pesanan', v.kode_pesanan], ['Tanggal', tgl(v.tanggal)], ['Jumlah tagihan', v.item], ['Total', rupiah(v.total)]].map((x) => '<tr><td class="muted">' + x[0] + '</td><td class="tebal">' + esc(x[1]) + '</td></tr>').join('') + '</tbody></table>' : '') +
      '<a class="btn penuh" href="#/">' + ik('home', 's') + 'Ke beranda</a></div>';
  });
} });

/* ---------- MASUK ---------- */
Router.daftar('masuk', { akses: 'publik', tata: 'polos', judul: 'Masuk', render(ctx) {
  const ke = ctx.q.ke || '';
  ctx.el.innerHTML = '<div class="masuk"><section class="masuk-kiri"><a class="baris" href="#/" style="text-decoration:none;gap:12px"><span class="logo-kotak" style="width:48px;height:48px">' + ik('folder', 'l') + '</span><b style="font-family:var(--f-judul);font-size:20px">Arsip Digital</b></a>' +
    '<div style="margin:auto 0;position:relative;z-index:1;padding:28px 0"><span class="pil-gelap">Portal Arsip Digital Achmad Syarifudin</span><h1>Arsip Aplikasi, Master Prompt, Skill Jenius & Layanan WebApp</h1>' +
    '<p class="sembunyi-hp">Akses terpusat untuk mengelola aset digital, dokumentasi karya, panduan teknis, dan layanan dukungan dalam satu ekosistem yang terstruktur.</p></div>' +
    '<div class="baris antara sembunyi-hp" style="border-top:1px solid #2F353B;padding-top:18px;position:relative;z-index:1;color:#C9CDD2;font-size:13px"><span>© ' + new Date().getFullYear() + ' Portal Arsip Digital</span><span class="baris" style="color:#fff;font-weight:600"><span style="width:8px;height:8px;border-radius:50%;background:#22C55E"></span>Sistem Online</span></div></section>' +
    '<section class="masuk-kanan"><div class="kartu-masuk"><div><h1 style="font-size:28px">Selamat datang</h1><p class="muted" style="margin-top:6px">Masuk ke akun Anda untuk melanjutkan</p></div>' +
    '<div class="tombol-google" id="gBtn"><button class="btn penuh besar" id="gCadangan" disabled>' + GOOGLE_G + 'Masuk dengan Google</button></div><div class="atau">atau</div>' +
    '<form class="tumpuk" id="fMasuk" novalidate>' + Form.medan({ k: 'username', label: 'Username', ph: 'Masukkan username', ac: 'username' }) + Form.medan({ k: 'sandi', label: 'Kata sandi', jenis: 'sandi', ph: 'Masukkan kata sandi', ac: 'current-password' }) +
    '<button class="btn primer besar penuh" type="submit">Masuk</button></form><a class="btn polos" href="#/" style="justify-self:center">' + ik('arrow-l', 's') + 'Kembali ke beranda</a>' +
    '<p class="muted kecil" style="text-align:center">Tamu baru cukup masuk dengan Google untuk membuat tiket Helpdesk.</p></div></section></div>';
  const selesai = () => { Shell.tata = ''; UI.toast('Selamat datang, ' + (Sesi.me.nama || ''), 'ok'); location.hash = '#/' + (ke && Halaman[ke] ? ke : Router.awal()); prefetchPeran(); };
  ctx.on('submit', '#fMasuk', (e) => {
    e.preventDefault(); const f = e.target, b = $('button[type=submit]', f), d = Form.baca(f);
    if (!d.username || !d.sandi) return Form.galat(f, { message: 'Isi username dan kata sandi.', fields: Object.assign({}, d.username ? {} : { username: 'Wajib diisi.' }, d.sandi ? {} : { sandi: 'Wajib diisi.' }) });
    b.classList.add('sibuk'); Sesi.login('auth.login', { username: d.username, sandi: d.sandi }).then(selesai, (er) => { b.classList.remove('sibuk'); Form.galat(f, er); });
  });
  ctx.nanti(() => {
    Q('auth.config', {}).then((c) => {
      if (!c.googleClientId) { const g = $('#gCadangan'); if (g) { g.title = 'Login Google belum diaktifkan oleh Superadmin'; g.insertAdjacentHTML('afterend', '<small class="muted" style="display:block;text-align:center;margin-top:6px">Login Google belum diaktifkan.</small>'); } return; }
      return muatSkrip('https://accounts.google.com/gsi/client').then(() => {
        google.accounts.id.initialize({ client_id: c.googleClientId, callback: (resp) => { Muat.mulai(); Sesi.login('auth.google', { idToken: resp.credential }).then(() => { Muat.selesai(); selesai(); }, (er) => { Muat.selesai(); UI.galat(er); }); } });
        const w = $('#gBtn'); if (!w) return; w.innerHTML = ''; google.accounts.id.renderButton(w, { theme: 'outline', size: 'large', width: Math.min(388, w.offsetWidth || 340), text: 'continue_with', shape: 'rectangular', locale: 'id' });
      });
    }).catch(() => { });
  });
} });

/* ---------- Terkunci / dilarang ---------- */
Router.daftar('terkunci', { akses: 'publik', judul: 'Masuk untuk mengakses', render(ctx) {
  const nama = NAMA_MODUL[ctx.kunci] || 'Modul ini';
  ctx.el.innerHTML = '<div class="kartu terkunci" style="max-width:620px;margin:40px auto;min-height:320px"><div class="samar"><i style="width:50%"></i><i></i><i style="width:75%"></i><i></i><i style="width:60%"></i><i style="width:85%"></i></div>' +
    '<div class="isi"><span class="gembok" style="width:56px;height:56px">' + ik('lock') + '</span><h2>' + esc(nama) + '</h2><p class="muted">Masuk untuk mengakses fitur ini.</p>' +
    '<div class="baris" style="justify-content:center;margin-top:10px"><a class="btn primer" href="#/masuk?ke=' + encodeURIComponent(ctx.kunci || '') + '">Masuk</a><a class="btn" href="#/produk">Lihat Produk</a></div></div></div>';
} });
Router.daftar('dilarang', { akses: 'masuk', judul: 'Akses ditolak', render(ctx) {
  ctx.el.innerHTML = '<div class="kartu">' + UI.kosong('Anda tidak memiliki akses ke halaman ini.', 'lock', '<a class="btn primer" href="#/' + Router.awal() + '">Kembali</a>') + '</div>';
} });
