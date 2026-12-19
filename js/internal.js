/* =====================================================================
 * internal.js — Menu internal: Dashboard (KPI, grafik, laporan + ekspor), Koleksi (Jenis, Perpustakaan,
 * Master Prompt, Skill Jenius, Karya, Panduan) dengan kartu/daftar, filter, aksi massal, paginasi;
 * Pesanan (kanban + panel detail), Pesanan Saya, Beranda Tamu, Helpdesk, Manajemen User, Log, Pengaturan, Profil.
 * ===================================================================== */
'use strict';
const STAF_R = ['superadmin', 'admin'];
const jenisList = () => (Sesi.boot && Sesi.boot.jenis) || [];
const namaJenis = (id) => (jenisList().find((j) => j.id_jenis === id) || {}).nama_jenis || '-';
const domain = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u || ''; } };
const WARNA_JENIS = ['', 'biru', 'hijau', 'abu'];

/* ====================== KOLEKSI (generik) ====================== */
const KOL = {
  app: { judul: 'Perpustakaan Aplikasi', satuan: 'Aplikasi', hal: 'perpustakaan', kunci: 'id_app', nama: 'nama_app', lap: 'aplikasi', ikon: 'apps',
    defs: () => [{ k: 'nama_app', label: 'Nama aplikasi', wajib: true }, { k: 'id_jenis', label: 'Jenis aplikasi', jenis: 'select', wajib: true, kosong: 'Pilih jenis…', opsi: jenisList().map((j) => [j.id_jenis, j.nama_jenis]) },
      { k: 'status', label: 'Status', jenis: 'select', opsi: ['Aktif', 'Beta', 'Arsip'] }, { k: 'visibilitas', label: 'Visibilitas', jenis: 'select', opsi: Sesi.sa() ? ['Publik', 'Privat'] : ['Publik'], bantu: 'Privat = tidak tampil di katalog publik & hanya Superadmin.' },
      { k: 'versi', label: 'Versi', ph: '1.0.0' }, { k: 'harga', label: 'Harga (teks bebas)', ph: 'Mulai Rp 750.000' },
      { k: 'url_produksi', label: 'Link produksi', jenis: 'url', ph: 'https://' }, { k: 'url_demo', label: 'Link demo', jenis: 'url', ph: 'https://' },
      { k: 'deskripsi', label: 'Deskripsi', jenis: 'textarea', lebar: true, baris: 3 }, { k: 'fitur', label: 'Fitur (satu per baris)', jenis: 'textarea', baris: 4 }, { k: 'akun_demo', label: 'Info akun demo', jenis: 'textarea', baris: 4, ph: 'User: demo\nSandi: demo123' },
      { k: 'unggulan', label: 'Unggulan di beranda', jenis: 'saklar', teksSaklar: 'Tampilkan sebagai produk unggulan' }, { k: 'cover', label: 'Gambar cover', jenis: 'berkas', terima: 'image/jpeg,image/png', ph: 'JPG/PNG, rasio 16:9' }]
      .concat(Sesi.sa() ? [{ k: 'url_script', label: 'Link Script (khusus Superadmin)', jenis: 'url' }, { k: 'url_sheet', label: 'Link Sheet (khusus Superadmin)', jenis: 'url' }, { k: 'url_backup', label: 'Link file backup (Drive)', jenis: 'url', lebar: true }] : [])
      .concat([{ k: 'catatan_teknis', label: 'Catatan teknis', jenis: 'textarea', lebar: true, baris: 3 }]) },
  prompt: { judul: 'Master Prompt', satuan: 'Prompt', hal: 'prompt', kunci: 'id_prompt', nama: 'judul', lap: 'prompt', ikon: 'sparkles',
    defs: () => [{ k: 'judul', label: 'Judul', wajib: true, lebar: true }, { k: 'kategori', label: 'Kategori', ph: 'Perencanaan, Kode, Desain…' }, { k: 'tag', label: 'Tag (pisahkan koma)', ph: 'prd, gas' },
      { k: 'versi', label: 'Versi', ph: '1.0' }, { k: 'visibilitas', label: 'Visibilitas', jenis: 'select', opsi: Sesi.sa() ? ['Publik', 'Privat'] : ['Publik'] },
      { k: 'isi_prompt', label: 'Isi prompt', jenis: 'textarea', wajib: true, lebar: true, baris: 12, mono: true }, { k: 'catatan', label: 'Catatan penggunaan', jenis: 'textarea', lebar: true, baris: 3 }] },
  skill: { judul: 'Skill Jenius', satuan: 'Skill', hal: 'skill', kunci: 'id_skill', nama: 'nama_skill', lap: 'skill', ikon: 'brain',
    defs: () => [{ k: 'nama_skill', label: 'Nama skill', wajib: true }, { k: 'kategori', label: 'Kategori' }, { k: 'versi', label: 'Versi', ph: '1.0' }, { k: 'status', label: 'Status', jenis: 'select', opsi: ['Aktif', 'Arsip'] },
      { k: 'visibilitas', label: 'Visibilitas', jenis: 'select', opsi: Sesi.sa() ? ['Publik', 'Privat'] : ['Publik'] }, { k: 'lampiran', label: 'Lampiran (Drive)', jenis: 'berkas' },
      { k: 'deskripsi', label: 'Deskripsi', jenis: 'textarea', lebar: true, baris: 2 }, { k: 'instruksi_skill', label: 'Instruksi terstruktur', jenis: 'textarea', wajib: true, lebar: true, baris: 12, mono: true }] },
  karya: { judul: 'Karya Portofolio', satuan: 'Karya', hal: 'karya', kunci: 'id_karya', nama: 'judul_karya', ikon: 'briefcase',
    defs: () => [{ k: 'judul_karya', label: 'Judul karya', wajib: true, lebar: true }, { k: 'id_app', label: 'Aplikasi terkait', jenis: 'select', kosong: '— Tidak ada —', opsi: (Data.intip('koleksi.list', { k: 'app' }) || []).map((a) => [a.id_app, a.nama_app]) },
      { k: 'tahun', label: 'Tahun', jenis: 'number', ph: String(new Date().getFullYear()) }, { k: 'klien', label: 'Klien / instansi' }, { k: 'tampil_landing', label: 'Tampil di landing', jenis: 'saklar', teksSaklar: 'Tampilkan di beranda publik' },
      { k: 'ringkasan', label: 'Ringkasan', jenis: 'textarea', lebar: true }, { k: 'thumbnail', label: 'Thumbnail', jenis: 'berkas', terima: 'image/jpeg,image/png', lebar: true }] },
  panduan: { judul: 'Panduan', satuan: 'Panduan', hal: 'panduan', kunci: 'id_panduan', nama: 'judul', ikon: 'book',
    defs: () => [{ k: 'judul', label: 'Judul', wajib: true, lebar: true }, { k: 'kategori', label: 'Kategori', ph: 'SOP, Tutorial, Instalasi…' }, { k: 'jenis_media', label: 'Jenis media', jenis: 'select', opsi: ['PDF', 'Video', 'Dokumen', 'Tautan'] },
      { k: 'target_role', label: 'Untuk', jenis: 'select', opsi: [['semua', 'Semua pengguna login'], ['tamu', 'Tamu berakun'], ['admin', 'Admin & Superadmin']] }, { k: 'url_file_drive', label: 'Link file Drive / video', jenis: 'url', ph: 'https://drive.google.com/…' },
      { k: 'konten_ringkas', label: 'Ringkasan isi', jenis: 'textarea', lebar: true, baris: 5 }] },
  jenis: { judul: 'Jenis Aplikasi', satuan: 'Jenis', hal: 'jenis', kunci: 'id_jenis', nama: 'nama_jenis', ikon: 'shapes',
    defs: () => [{ k: 'nama_jenis', label: 'Nama jenis', wajib: true }, { k: 'ikon', label: 'Ikon', jenis: 'select', opsi: [['clipboard-check', 'Supervisi'], ['wallet', 'Keuangan'], ['book', 'Kurikulum'], ['pencil', 'Ujian'], ['graduation', 'LMS'], ['building', 'Administrasi'], ['apps', 'Umum'], ['code', 'Kode'], ['database', 'Data']] },
      { k: 'urutan', label: 'Urutan', jenis: 'number' }, { k: 'deskripsi', label: 'Deskripsi', jenis: 'textarea', lebar: true, baris: 3 }] }
};

const Koleksi = {
  form(k, row) {
    const c = KOL[k], baru = !row; row = row || {};
    const lanjut = () => UI.modal({ judul: (baru ? 'Tambah ' : 'Ubah ') + c.satuan, ukuran: k === 'app' || k === 'prompt' || k === 'skill' ? 'lebar' : '', tombol: baru ? 'Tambah' : 'Simpan perubahan',
      isi: Form.render(c.defs(), Object.assign({ status: 'Aktif', visibilitas: 'Publik', target_role: 'semua' }, row)),
      ok: (m) => {
        const d = Form.baca(m.b); if (!baru) d[c.kunci] = row[c.kunci];
        const fi = $('input[type=file]', m.b), f = fi && fi.files[0];
        return bacaBerkas(f).then((data) => T('koleksi.simpan', { k, data: d, berkas: data ? { data } : undefined }, { sesudah: [['koleksi.list', { k }]] }))
          .then(() => { UI.toast(c.satuan + (baru ? ' ditambahkan' : ' disimpan'), 'ok'); if (k === 'jenis') Sesi.muatBoot().catch(() => { }); Router.segarkanDiam(); });
      } });
    if (k === 'karya' && !Data.intip('koleksi.list', { k: 'app' })) Q('koleksi.list', { k: 'app' }).then(lanjut, lanjut); else lanjut();
  },
  hapus(k, ids) {
    const c = KOL[k];
    return UI.konfirmasi('Hapus ' + ids.length + ' ' + c.satuan.toLowerCase() + '?', 'Data yang dihapus tidak bisa dikembalikan dari aplikasi.', 'Hapus', true).then((y) => {
      if (!y) return; Data.ubahLokal('koleksi.list', { k }, (d) => d.filter((r) => ids.indexOf(r[c.kunci]) < 0)); HST.get(c.hal).pilih = {}; Router.segarkanDiam();   // optimistic
      return T('koleksi.hapus', { k, ids }, { sesudah: [['koleksi.list', { k }]] }).then((r) => { UI.toast(r.dihapus + ' data dihapus', 'ok'); Router.segarkanDiam(); }, (er) => { UI.galat(er); Router.segarkanDiam(); });
    });
  },
  massal(k, ids, patch) {
    const c = KOL[k];
    Data.ubahLokal('koleksi.list', { k }, (d) => d.map((r) => ids.indexOf(r[c.kunci]) >= 0 ? Object.assign({}, r, patch) : r)); Router.segarkanDiam();
    return T('koleksi.massal', { k, ids, patch }, { sesudah: [['koleksi.list', { k }]] }).then((r) => UI.toast(r.diubah + ' data diperbarui', 'ok'), (er) => { UI.galat(er); Router.segarkanDiam(); });
  },
  kartu(k, r, pilih) {
    const c = KOL[k], id = r[c.kunci], cb = '<input type="checkbox" class="cek" data-pilih="' + esc(id) + '"' + (pilih ? ' checked' : '') + ' aria-label="Pilih">';
    const menu = '<button class="btn polos ikon kecil" data-menu="' + esc(id) + '" aria-label="Menu">' + ik('more') + '</button>';
    const vis = r.visibilitas === 'Privat' ? '<span class="badge" title="Privat">' + ik('lock', 's') + '</span>' : '';
    if (k === 'app') {
      const ji = jenisList().findIndex((j) => j.id_jenis === r.id_jenis), jj = jenisList()[ji] || {};
      return '<article class="kartu aset klik' + (pilih ? ' dipilih' : '') + '" data-buka="' + esc(id) + '"><div class="atas">' + cb + '<span class="kanan" style="margin-left:auto">' + vis + UI.badgeStatus(r.status) + menu + '</span></div>' +
        '<div class="tengah"><span class="ikon-kotak besar ' + WARNA_JENIS[Math.max(0, ji) % 4] + '">' + ik(jj.ikon || 'apps') + '</span><span class="nama">' + esc(r.nama_app) + '</span><span class="sub">' + esc(jj.nama_jenis || '-') + '</span></div>' +
        '<div class="rinci"><div>' + ik('link', 's') + '<span>' + esc(domain(r.url_produksi || r.url_demo) || 'Belum ada tautan') + '</span></div><div>' + ik('calendar', 's') + '<span>Diperbarui ' + tgl(r.updated_at) + '</span></div></div></article>';
    }
    if (k === 'prompt') return '<article class="kartu aset' + (pilih ? ' dipilih' : '') + '"><div class="atas">' + cb + '<span class="tag">' + esc(r.kategori || 'Umum') + '</span><span class="kanan" style="margin-left:auto">' + vis + (r.versi ? '<span class="tag">v' + esc(r.versi) + '</span>' : '') + menu + '</span></div>' +
      '<h3 class="potong-2">' + esc(r.judul) + '</h3><div class="prompt-isi">' + esc(r.isi_prompt) + '</div><div class="pil-grid">' + String(r.tag || '').split(',').filter((t) => t.trim()).slice(0, 4).map((t) => '<span class="tag">#' + esc(t.trim()) + '</span>').join('') + '</div>' +
      '<div class="baris"><button class="btn primer kecil" data-salin="' + esc(id) + '">' + ik('copy', 's') + 'Salin 1-Klik</button><button class="btn kecil" data-buka="' + esc(id) + '">' + ik('eye', 's') + 'Lihat</button><small class="muted kanan">' + tgl(r.updated_at) + '</small></div></article>';
    if (k === 'skill') return '<article class="kartu aset' + (pilih ? ' dipilih' : '') + '"><div class="atas">' + cb + '<span class="tag">' + esc(r.kategori || 'Umum') + '</span><span class="kanan" style="margin-left:auto">' + vis + UI.badgeStatus(r.status) + menu + '</span></div>' +
      '<div class="baris"><span class="ikon-kotak biru">' + ik('brain') + '</span><div style="min-width:0;flex:1"><h3 class="potong">' + esc(r.nama_skill) + '</h3><small class="muted">v' + esc(r.versi || '1.0') + ' · ' + tgl(r.updated_at) + '</small></div></div>' +
      '<p class="muted potong-2">' + esc(r.deskripsi || String(r.instruksi_skill).slice(0, 140)) + '</p><div class="baris"><button class="btn primer kecil" data-salin="' + esc(id) + '">' + ik('copy', 's') + 'Salin instruksi</button><button class="btn kecil" data-buka="' + esc(id) + '">' + ik('eye', 's') + 'Lihat</button>' +
      (r.file_id_lampiran ? '<a class="btn polos kecil" href="https://drive.google.com/file/d/' + esc(r.file_id_lampiran) + '/view" target="_blank" rel="noopener">' + ik('folder', 's') + 'Lampiran</a>' : '') + '</div></article>';
    if (k === 'karya') return '<article class="kartu aset' + (pilih ? ' dipilih' : '') + '" style="padding:0;overflow:hidden"><div class="cover" style="border-radius:0">' + (r.file_id_thumbnail ? '<img src="https://drive.google.com/thumbnail?id=' + esc(r.file_id_thumbnail) + '&sz=w600" alt="" loading="lazy" referrerpolicy="no-referrer">' : ik('briefcase', 'l')) + '</div>' +
      '<div class="tumpuk" style="padding:0 16px 16px"><div class="atas">' + cb + (String(r.tampil_landing) === 'ya' ? '<span class="badge ok">Di landing</span>' : '') + '<span class="kanan" style="margin-left:auto">' + menu + '</span></div><h3>' + esc(r.judul_karya) + '</h3>' +
      '<small class="muted">' + esc([r.klien, r.tahun].filter(Boolean).join(' · ') || '-') + '</small><p class="muted potong-2">' + esc(r.ringkasan || '') + '</p></div></article>';
    if (k === 'panduan') { const ikn = { PDF: 'file', Video: 'video', Dokumen: 'note', Tautan: 'link' }[r.jenis_media] || 'book';
      return '<article class="kartu aset' + (pilih ? ' dipilih' : '') + '"><div class="atas">' + (Sesi.staf() ? cb : '') + '<span class="tag">' + esc(r.kategori || 'Panduan') + '</span><span class="kanan" style="margin-left:auto">' + (Sesi.staf() ? '<span class="tag">' + esc(r.target_role || 'semua') + '</span>' + menu : '') + '</span></div>' +
        '<div class="baris"><span class="ikon-kotak">' + ik(ikn) + '</span><h3 style="flex:1;min-width:0">' + esc(r.judul) + '</h3></div><p class="muted potong-2">' + esc(r.konten_ringkas || '') + '</p>' +
        '<div class="baris">' + (r.url_file_drive ? '<a class="btn primer kecil" href="' + esc(r.url_file_drive) + '" target="_blank" rel="noopener">' + ik('ext', 's') + 'Buka / Unduh</a>' : '') + '<button class="btn kecil" data-buka="' + esc(id) + '">' + ik('eye', 's') + 'Ringkasan</button><small class="muted kanan">' + tgl(r.updated_at) + '</small></div></article>'; }
    if (k === 'jenis') { const n = (Data.intip('koleksi.list', { k: 'app' }) || []).filter((a) => a.id_jenis === id).length;
      return '<article class="kartu aset' + (pilih ? ' dipilih' : '') + '"><div class="atas">' + cb + '<span class="kanan" style="margin-left:auto"><span class="tag">#' + esc(r.urutan) + '</span>' + menu + '</span></div><div class="tengah"><span class="ikon-kotak besar">' + ik(r.ikon || 'apps') + '</span>' +
        '<span class="nama">' + esc(r.nama_jenis) + '</span><span class="sub">' + n + ' aplikasi</span></div><p class="muted potong-2" style="text-align:center">' + esc(r.deskripsi || '') + '</p>' +
        '<a class="btn kecil" href="#/perpustakaan?jenis=' + encodeURIComponent(id) + '">' + ik('apps', 's') + 'Lihat aplikasi</a></article>'; }
    return '';
  },
  detail(k, r) {
    const c = KOL[k];
    const isi = k === 'prompt' ? r.isi_prompt : k === 'skill' ? r.instruksi_skill : k === 'panduan' ? r.konten_ringkas : '';
    if (k === 'app') {
      const baris = [['Jenis', namaJenis(r.id_jenis)], ['Status', UI.badgeStatus(r.status)], ['Visibilitas', esc(r.visibilitas)], ['Versi', esc(r.versi || '-')], ['Harga', esc(r.harga || '-')],
        ['Produksi', r.url_produksi ? '<a href="' + esc(r.url_produksi) + '" target="_blank" rel="noopener">' + esc(domain(r.url_produksi)) + '</a>' : '-'], ['Demo', r.url_demo ? '<a href="' + esc(r.url_demo) + '" target="_blank" rel="noopener">' + esc(domain(r.url_demo)) + '</a>' : '-']]
        .concat(Sesi.sa() ? [['Script', r.url_script ? '<a href="' + esc(r.url_script) + '" target="_blank" rel="noopener">Buka script ' + ik('ext', 's') + '</a>' : '-'], ['Sheet', r.url_sheet ? '<a href="' + esc(r.url_sheet) + '" target="_blank" rel="noopener">Buka sheet ' + ik('ext', 's') + '</a>' : '-'], ['Backup', r.url_backup ? '<a href="' + esc(r.url_backup) + '" target="_blank" rel="noopener">Buka backup ' + ik('ext', 's') + '</a>' : '-']] : [])
        .concat([['Diperbarui', tgl(r.updated_at, true)]]);
      const l = UI.laci({ kepala: '<div style="flex:1;min-width:0"><small class="muted">' + esc(r.id_app) + '</small><h2 style="font-size:19px">' + esc(r.nama_app) + '</h2></div>',
        isi: '<table class="tabel"><tbody>' + baris.map((b) => '<tr><td class="muted" style="width:120px">' + b[0] + '</td><td>' + b[1] + '</td></tr>').join('') + '</tbody></table>' +
          (r.deskripsi ? '<div><div class="seksi-lbl">Deskripsi</div><p>' + esc(r.deskripsi) + '</p></div>' : '') + (r.fitur ? '<div><div class="seksi-lbl">Fitur</div><p style="white-space:pre-wrap">' + esc(r.fitur) + '</p></div>' : '') +
          (r.akun_demo ? '<div><div class="seksi-lbl">Akun demo</div><div class="prompt-isi" style="max-height:none">' + esc(r.akun_demo) + '</div></div>' : '') + (r.catatan_teknis ? '<div><div class="seksi-lbl">Catatan teknis</div><p style="white-space:pre-wrap">' + esc(r.catatan_teknis) + '</p></div>' : '') +
          '<div class="baris"><button class="btn primer" data-ubah>' + ik('edit', 's') + 'Ubah</button>' + (Sesi.sa() ? '<button class="btn bahaya" data-hapus>' + ik('trash', 's') + 'Hapus</button>' : '') + '</div>' });
      $('[data-ubah]', l.el).onclick = () => { l.tutup(); Koleksi.form(k, r); }; const h = $('[data-hapus]', l.el); if (h) h.onclick = () => { l.tutup(); Koleksi.hapus(k, [r.id_app]); };
      return;
    }
    UI.modal({ judul: r[c.nama], ukuran: 'lebar', kaki: '<button class="btn" data-tutup>Tutup</button>' + (Sesi.staf() ? '<button class="btn" data-ubah>' + ik('edit', 's') + 'Ubah</button>' : '') + (isi ? '<button class="btn primer" data-salin-isi>' + ik('copy', 's') + 'Salin</button>' : ''),
      isi: (r.catatan ? '<p class="muted" style="margin-bottom:10px">' + esc(r.catatan) + '</p>' : '') + '<pre class="prompt-isi" style="max-height:60vh;overflow:auto;margin:0;white-space:pre-wrap">' + esc(isi || r.ringkasan || '') + '</pre>',
      siap: (m) => { const s = $('[data-salin-isi]', m.el); if (s) s.onclick = () => salin(isi, c.satuan); const u = $('[data-ubah]', m.el); if (u) u.onclick = () => { m.tutup(); Koleksi.form(k, r); }; } });
  },
  /* Pabrik halaman koleksi */
  halaman(k, opsi) {
    const c = KOL[k]; opsi = opsi || {};
    return { judul: c.judul, peran: opsi.peran || STAF_R, kerangka: 'kartu', muat: () => [['koleksi.list', { k }]].concat(k === 'jenis' ? [['koleksi.list', { k: 'app' }]] : []),
      render(ctx) {
        return Promise.all(this.muat().map((x) => Q(x[0], x[1]))).then((h) => {
          if (ctx.basi()) return;
          const data = h[0], st = ctx.st, staf = Sesi.staf(); st.tampil = st.tampil || 'kartu'; st.pilih = st.pilih || {}; st.per = st.per || (k === 'app' ? 12 : 9);
          if (ctx.q.jenis) st.f_jenis = ctx.q.jenis;
          const saring = (r) => (!st.f_jenis || r.id_jenis === st.f_jenis) && (!st.f_status || r.status === st.f_status) && (!st.f_vis || r.visibilitas === st.f_vis) && (!st.f_kat || r.kategori === st.f_kat);
          const kat = Array.from(new Set(data.map((r) => r.kategori).filter(Boolean))).sort();
          const kolomTabel = {
            app: [{ k: 'nama_app', label: 'Nama', render: (r) => '<b>' + esc(r.nama_app) + '</b>' }, { k: 'id_jenis', label: 'Jenis', render: (r) => esc(namaJenis(r.id_jenis)) }, { k: 'status', label: 'Status', render: (r) => UI.badgeStatus(r.status) },
              { k: 'visibilitas', label: 'Visibilitas' }, { k: 'url_produksi', label: 'Tautan', render: (r) => esc(domain(r.url_produksi || r.url_demo)) }, { k: 'updated_at', label: 'Diperbarui', render: (r) => tgl(r.updated_at) }],
            prompt: [{ k: 'judul', label: 'Judul', render: (r) => '<b>' + esc(r.judul) + '</b>' }, { k: 'kategori', label: 'Kategori' }, { k: 'tag', label: 'Tag' }, { k: 'versi', label: 'Versi' }, { k: 'visibilitas', label: 'Visibilitas' },
              { k: 'aksi', label: '', urut: false, render: (r) => '<button class="btn kecil" data-salin="' + esc(r.id_prompt) + '">' + ik('copy', 's') + 'Salin</button>' }],
            skill: [{ k: 'nama_skill', label: 'Nama', render: (r) => '<b>' + esc(r.nama_skill) + '</b>' }, { k: 'kategori', label: 'Kategori' }, { k: 'versi', label: 'Versi' }, { k: 'status', label: 'Status', render: (r) => UI.badgeStatus(r.status) }, { k: 'visibilitas', label: 'Visibilitas' }],
            panduan: [{ k: 'judul', label: 'Judul', render: (r) => '<b>' + esc(r.judul) + '</b>' }, { k: 'kategori', label: 'Kategori' }, { k: 'jenis_media', label: 'Media' }, { k: 'target_role', label: 'Untuk' }, { k: 'updated_at', label: 'Diperbarui', render: (r) => tgl(r.updated_at) }],
            karya: [{ k: 'judul_karya', label: 'Judul', render: (r) => '<b>' + esc(r.judul_karya) + '</b>' }, { k: 'klien', label: 'Klien' }, { k: 'tahun', label: 'Tahun' }, { k: 'tampil_landing', label: 'Landing' }],
            jenis: [{ k: 'urutan', label: '#' }, { k: 'nama_jenis', label: 'Nama', render: (r) => '<b>' + esc(r.nama_jenis) + '</b>' }, { k: 'deskripsi', label: 'Deskripsi' }]
          }[k];
          const opsiTabel = { id: k, kolom: kolomTabel, data, st, saring, pilih: staf, kunci: c.kunci, klik: (r) => Koleksi.detail(k, r), kosong: 'Belum ada ' + c.satuan.toLowerCase() + '.' };
          const gambar = () => {
            const q = String(st.q || '').toLowerCase(), rows = data.filter((r) => saring(r) && (!q || JSON.stringify(r).toLowerCase().indexOf(q) >= 0)), n = Tabel.terpilih(st).length;
            let isi;
            if (st.tampil === 'daftar') isi = Tabel.render(opsiTabel);
            else { const jml = Math.max(1, Math.ceil(rows.length / st.per)); st.hal = Math.min(st.hal || 1, jml); const pot = rows.slice((st.hal - 1) * st.per, st.hal * st.per);
              isi = (pot.length ? '<div class="grid-kartu">' + pot.map((r) => Koleksi.kartu(k, r, st.pilih[r[c.kunci]])).join('') + '</div>' : '<div class="kartu">' + UI.kosong(st.q || st.f_jenis || st.f_status ? 'Tidak ada yang cocok dengan filter.' : 'Belum ada ' + c.satuan.toLowerCase() + '.', c.ikon, staf ? '<button class="btn primer" data-tambah>' + ik('plus', 's') + 'Tambah ' + c.satuan + '</button>' : '') + '</div>') +
                (rows.length > st.per ? UI.pager(rows.length, st.hal, st.per, k) : ''); }
            $('#isiKol', ctx.el).innerHTML = (n ? '<div class="massal"><span class="n">' + n + ' dipilih</span>' +
              (k === 'app' ? '<button class="btn polos kecil" data-massal="status:Aktif">Aktif</button><button class="btn polos kecil" data-massal="status:Beta">Beta</button><button class="btn polos kecil" data-massal="status:Arsip">' + ik('archive', 's') + 'Arsipkan</button>' : '') +
              (k === 'skill' ? '<button class="btn polos kecil" data-massal="status:Aktif">Aktif</button><button class="btn polos kecil" data-massal="status:Arsip">Arsipkan</button>' : '') +
              (k === 'karya' ? '<button class="btn polos kecil" data-massal="tampil_landing:ya">Tampil di landing</button><button class="btn polos kecil" data-massal="tampil_landing:tidak">Sembunyikan</button>' : '') +
              (Sesi.sa() && ['app', 'prompt', 'skill'].indexOf(k) >= 0 ? '<button class="btn polos kecil" data-massal="visibilitas:Privat">' + ik('lock', 's') + 'Privat</button><button class="btn polos kecil" data-massal="visibilitas:Publik">Publik</button>' : '') +
              (Sesi.sa() ? '<button class="btn polos kecil bahaya" data-hapus-massal>' + ik('trash', 's') + 'Hapus</button>' : '') + '<button class="btn polos kecil kanan" data-batal-pilih>' + ik('x', 's') + '</button></div>' : '') + isi;
            $('#jmlKol', ctx.el).textContent = rows.length + ' ' + c.satuan;
          };
          ctx.el.innerHTML = '<div class="hal-h"><div class="judul"><h1><span id="jmlKol"></span></h1><span class="badge">' + esc(c.judul) + '</span></div>' +
            (staf ? '<button class="btn primer" data-tambah>' + ik('plus', 's') + 'Tambah ' + c.satuan + '</button>' : '') + '</div>' +
            '<div class="alat">' + (k === 'app' ? '<select class="inp" data-f="f_jenis" style="width:auto;height:40px"><option value="">Semua jenis</option>' + jenisList().map((j) => '<option value="' + esc(j.id_jenis) + '"' + (st.f_jenis === j.id_jenis ? ' selected' : '') + '>' + esc(j.nama_jenis) + '</option>').join('') + '</select>' : '') +
            (['app', 'skill'].indexOf(k) >= 0 ? '<select class="inp" data-f="f_status" style="width:auto;height:40px"><option value="">Semua status</option>' + (k === 'app' ? ['Aktif', 'Beta', 'Arsip'] : ['Aktif', 'Arsip']).map((s) => '<option' + (st.f_status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select>' : '') +
            (kat.length && ['prompt', 'skill', 'panduan'].indexOf(k) >= 0 ? '<select class="inp" data-f="f_kat" style="width:auto;height:40px"><option value="">Semua kategori</option>' + kat.map((s) => '<option' + (st.f_kat === s ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select>' : '') +
            (Sesi.sa() && ['app', 'prompt', 'skill'].indexOf(k) >= 0 ? '<select class="inp" data-f="f_vis" style="width:auto;height:40px"><option value="">Publik & Privat</option><option' + (st.f_vis === 'Publik' ? ' selected' : '') + '>Publik</option><option' + (st.f_vis === 'Privat' ? ' selected' : '') + '>Privat</option></select>' : '') +
            '<span class="kanan baris">' + (c.lap && staf ? '<button class="btn ikon" data-ekspor="xlsx" title="Unduh Excel">' + ik('download') + '</button><button class="btn ikon" data-ekspor="pdf" title="Unduh PDF">' + ik('file') + '</button>' : '') +
            '<button class="btn ikon sembunyi-hp" onclick="window.print()" title="Cetak">' + ik('printer') + '</button><span class="grup-btn"><button data-tampil="kartu" class="' + (st.tampil === 'kartu' ? 'aktif' : '') + '" title="Kartu">' + ik('grid', 's') + '</button>' +
            '<button data-tampil="daftar" class="' + (st.tampil === 'daftar' ? 'aktif' : '') + '" title="Daftar">' + ik('list', 's') + '</button></span></span></div><div id="isiKol"></div>';
          gambar();
          const cari = (id) => data.find((r) => String(r[c.kunci]) === String(id));
          ctx.on('change', '[data-f]', (e, s) => { st[s.dataset.f] = s.value; st.hal = 1; gambar(); });
          ctx.on('click', '[data-tampil]', (e, b) => { st.tampil = b.dataset.tampil; $$('[data-tampil]', ctx.el).forEach((x) => x.classList.toggle('aktif', x === b)); gambar(); });
          ctx.on('click', '[data-tambah]', () => Koleksi.form(k));
          ctx.on('click', '[data-salin]', (e, b) => { const r = cari(b.dataset.salin); if (r) salin(k === 'skill' ? r.instruksi_skill : r.isi_prompt, c.satuan); });
          ctx.on('click', '[data-buka]', (e, el) => { if (e.target.closest('input, [data-menu], a, [data-salin]')) return; const r = cari(el.dataset.buka); if (r) Koleksi.detail(k, r); });
          ctx.on('click', '[data-menu]', (e, b) => { e.stopPropagation(); const r = cari(b.dataset.menu); const it = [{ label: 'Lihat detail', ikon: 'eye', fn: () => Koleksi.detail(k, r) }, { label: 'Ubah', ikon: 'edit', fn: () => Koleksi.form(k, r) }];
            if (k === 'app' && r.url_demo) it.push({ label: 'Buka demo', ikon: 'ext', href: r.url_demo, baru: true });
            if (Sesi.sa()) it.push('-', { label: 'Hapus', ikon: 'trash', bahaya: true, fn: () => Koleksi.hapus(k, [r[c.kunci]]) }); UI.menu(b, it); });
          ctx.on('click', '[data-massal]', (e, b) => { const [f, v] = b.dataset.massal.split(':'), p = {}; p[f] = v; const ids = Tabel.terpilih(st); st.pilih = {}; Koleksi.massal(k, ids, p); });
          ctx.on('click', '[data-hapus-massal]', () => Koleksi.hapus(k, Tabel.terpilih(st)));
          ctx.on('click', '[data-batal-pilih]', () => { st.pilih = {}; gambar(); });
          ctx.on('click', '[data-ekspor]', (e, b) => Laporan.ekspor(c.lap, b.dataset.ekspor, { q: st.q, status: st.f_status, id_jenis: st.f_jenis }, b));
          if (st.tampil === 'daftar') Tabel.ikat(ctx, opsiTabel, gambar);
          else {
            ctx.on('change', '[data-pilih]', (e, cb) => { if (cb.checked) st.pilih[cb.dataset.pilih] = true; else delete st.pilih[cb.dataset.pilih]; gambar(); });
            ctx.on('click', '[data-hal]', (e, b) => { if (b.disabled) return; st.hal = +b.dataset.hal; gambar(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
            ctx.on('change', '[data-per]', (e, s) => { st.per = +s.value; st.hal = 1; gambar(); });
          }
        });
      } };
  }
};
Router.daftar('perpustakaan', Koleksi.halaman('app'));
Router.daftar('prompt', Koleksi.halaman('prompt'));
Router.daftar('skill', Koleksi.halaman('skill'));
Router.daftar('karya', Koleksi.halaman('karya'));
Router.daftar('panduan', Koleksi.halaman('panduan', { peran: ['superadmin', 'admin', 'tamu'] }));
Router.daftar('jenis', Koleksi.halaman('jenis'));

/* ====================== LAPORAN & EKSPOR ====================== */
const Laporan = {
  ekspor(jenis, format, filter, btn) {
    if (btn) btn.classList.add('sibuk'); UI.toast('Menyiapkan berkas ' + (format === 'pdf' ? 'PDF' : 'Excel') + '…');
    return T('laporan.ekspor', { jenis, format, filter: filter || {} }, { batasMs: 120000 }).then((r) => { if (btn) btn.classList.remove('sibuk'); unduhB64(r.data, r.nama, r.mime); UI.toast(r.baris + ' baris diunduh', 'ok'); },
      (er) => { if (btn) btn.classList.remove('sibuk'); UI.galat(er); });
  }
};
function unduhGrafik(svg, nama) {
  const s = new XMLSerializer().serializeToString(svg).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'), img = new Image(), vb = svg.viewBox.baseVal, sk = 3;
  img.onload = () => { const c = document.createElement('canvas'); c.width = vb.width * sk; c.height = vb.height * sk; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = nama + '.png'; a.click(); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace(/var\(--f-judul\)/g, 'sans-serif'));
}

/* ====================== DASHBOARD ====================== */
Router.daftar('dashboard', { judul: 'Dashboard', peran: STAF_R, kerangka: 'kartu',
  muat: (q) => [['dash.data', { periode: (q && q.periode) || HST.get('dashboard').periode || '30' }], ['laporan.tabel', { jenis: HST.get('dashboard').lap || 'pesanan' }]],
  render(ctx) {
    const st = ctx.st; st.periode = st.periode || '30'; st.lap = st.lap || 'pesanan'; st.lapSt = st.lapSt || {};
    return Promise.all(this.muat({}).map((x) => Q(x[0], x[1]))).then(([d, lap]) => {
      if (ctx.basi()) return;
      const k = d.kpi, sa = Sesi.sa();
      const kpi = [['Aplikasi', k.aplikasi, 'apps', ''], ['Master Prompt', k.prompt, 'sparkles', ''], ['Skill Jenius', k.skill, 'brain', ''], ['Pesanan Aktif', k.pesananAktif, 'clipboard', k.pesananBaru ? '+' + k.pesananBaru + ' baru' : ''], ['Tiket Open', k.tiketOpen, 'headset', '']];
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>Dashboard</h1><p>Ringkasan aset digital, pesanan, dan performa dukungan' + (sa ? '' : ' (statistik operasional)') + '.</p></div>' +
        '<select class="inp" id="periode" style="width:auto;height:42px">' + [['30', '30 hari terakhir'], ['90', '90 hari terakhir'], ['365', '12 bulan terakhir'], ['semua', 'Semua waktu']].map((p) => '<option value="' + p[0] + '"' + (st.periode === p[0] ? ' selected' : '') + '>' + p[1] + '</option>').join('') + '</select></div>' +
        '<div class="grid g5 kpi-grid" style="margin-bottom:20px">' + kpi.map((x) => '<div class="kartu kpi"><div class="atas"><span class="lbl">' + x[0] + '</span><span class="ikon-kotak">' + ik(x[2]) + '</span></div><div class="bawah"><span class="nilai">' + x[1] + '</span>' + (x[3] ? '<span class="badge ok">' + ik('trend', 's') + esc(x[3]) + '</span>' : '') + '</div></div>').join('') + '</div>' +
        '<div class="grid g3" style="margin-bottom:20px">' +
        '<div class="kartu"><div class="kartu-h"><h3>Pesanan per Bulan</h3><button class="btn ikon kecil" data-png="g1" title="Unduh PNG">' + ik('download', 's') + '</button></div><div id="g1">' + Grafik.batang(d.pesananPerBulan.map((x) => ({ label: bulanLbl(x.bulan), n: x.n })), { label: 'Pesanan per bulan' }) + '</div></div>' +
        '<div class="kartu"><div class="kartu-h"><h3>Status Tiket</h3><button class="btn ikon kecil" data-png="g2" title="Unduh PNG">' + ik('download', 's') + '</button></div><div id="g2">' + Grafik.donat([{ label: 'Open', n: d.statusTiket.Open, w: '#FFC929' }, { label: 'Proses', n: d.statusTiket.Proses, w: '#2563EB' }, { label: 'Solved', n: d.statusTiket.Solved, w: '#16A34A' }], { label: 'Status tiket', tengah: 'tiket' }) + '</div></div>' +
        '<div class="kartu"><div class="kartu-h"><h3>Aset per Jenis Aplikasi</h3><button class="btn ikon kecil" data-png="g3" title="Unduh PNG">' + ik('download', 's') + '</button></div><div id="g3">' + (d.asetPerJenis.length ? Grafik.hbatang(d.asetPerJenis, { label: 'Aset per jenis' }) : Grafik.hbatang(d.asetTipe)) + '</div></div></div>' +
        (sa && d.keuangan ? '<div class="grid g3" style="margin-bottom:20px"><div class="kartu" style="grid-column:span 2"><div class="kartu-h"><h3>Pembayaran Terverifikasi per Bulan</h3><span class="badge ok">' + rupiah(d.keuangan.lunasPeriode) + ' periode ini</span></div>' +
          Grafik.batang(d.keuangan.pendapatanPerBulan.map((x) => ({ label: bulanLbl(x.bulan), n: x.n })), { rp: true, warna: '#16A34A', label: 'Pendapatan', W: 760, H: 230 }) + '</div>' +
          '<div class="kartu tumpuk"><h3>Keuangan</h3><div class="kpi"><span class="lbl">Piutang (belum lunas)</span><span class="nilai" style="font-size:24px">' + rupiah(d.keuangan.piutang) + '</span></div>' +
          '<div class="kpi"><span class="lbl">Total pengguna</span><span class="nilai" style="font-size:24px">' + d.keuangan.pengguna + '</span></div><a class="btn" href="#/tagihan">' + ik('receipt', 's') + 'Kelola tagihan</a></div></div>' : '') +
        '<div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);margin-bottom:20px" id="gAkt"><div class="kartu"><div class="kartu-h"><h3>Aktivitas Terbaru</h3>' + (sa ? '<a class="btn polos kecil" href="#/log" style="color:#7A5A00">Lihat semua</a>' : '') + '</div>' +
        (d.aktivitas.length ? d.aktivitas.map((a) => '<div class="baris" style="padding:10px 0;border-top:1px solid var(--garis-2);flex-wrap:nowrap"><span class="avatar" style="width:36px;height:36px;font-size:13px">' + esc(inisial(a.nama)) + '</span><div style="flex:1;min-width:0"><b>' + esc(a.nama) + '</b> <span class="muted">' + esc(a.aksi.replace(/_/g, ' ')) + ' · ' + esc(a.modul) + '</span><div class="muted kecil potong">' + esc(a.detail) + '</div></div><small class="muted" style="white-space:nowrap">' + relatif(a.t) + '</small></div>').join('') : UI.kosong('Belum ada aktivitas.', 'history')) + '</div>' +
        '<div class="kartu tumpuk"><h3>Pintasan Cepat</h3>' + [['app', 'Tambah Aplikasi', 'Daftarkan aplikasi baru', 'plus'], ['prompt', 'Tambah Prompt', 'Simpan Master Prompt baru', 'sparkles'], ['skill', 'Skill Baru', 'Tambah modul Skill Jenius', 'zap']].map((x) =>
          '<button class="kartu rapat klik baris" style="text-align:left;flex-wrap:nowrap" data-cepat="' + x[0] + '"><span class="ikon-kotak">' + ik(x[3]) + '</span><span style="flex:1;min-width:0"><b>' + x[1] + '</b><br><small class="muted">' + x[2] + '</small></span>' + ik('chev-r', 's') + '</button>').join('') + '</div></div>' +
        '<div class="kartu" id="kLap"></div>';
      if (window.innerWidth < 1024) $('#gAkt', ctx.el).style.gridTemplateColumns = 'minmax(0,1fr)';
      const ls = st.lapSt;
      const gambarLap = () => {
        const L = lap, opsi = { id: 'lap', kolom: L.kolom.map((c) => ({ k: c.k, label: c.label, kelas: c.k === 'jumlah' ? 'angka' : '', render: c.k === 'status' ? (r) => UI.badgeStatus(r.status) : c.k === 'jumlah' ? (r) => rupiah(r.jumlah) : /_at$|tanggal|created|jatuh/.test(c.k) ? (r) => tgl(r[c.k]) : null })),
          data: L.baris, st: ls, saring: (r) => { const t = String(r[L.tgl]).slice(0, 10); return (!ls.status || r.status === ls.status) && (!ls.dari || t >= ls.dari) && (!ls.sampai || t <= ls.sampai); }, kosong: 'Tidak ada data untuk filter ini.' };
        const status = Array.from(new Set(L.baris.map((r) => r.status).filter(Boolean)));
        $('#kLap', ctx.el).innerHTML = '<div class="kartu-h" style="flex-wrap:wrap"><div><h3>' + esc(L.judul) + '</h3><p class="muted kecil">Filter lalu unduh sebagai Excel atau PDF.</p></div><div class="baris">' +
          '<select class="inp" id="lapJenis" style="width:auto;height:38px">' + [['pesanan', 'Pesanan'], ['aplikasi', 'Aplikasi'], ['tiket', 'Tiket'], ['tagihan', 'Tagihan'], ['prompt', 'Master Prompt'], ['skill', 'Skill Jenius']].map((x) => '<option value="' + x[0] + '"' + (st.lap === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>' +
          '<select class="inp" id="lapStatus" style="width:auto;height:38px"><option value="">Status: Semua</option>' + status.map((s) => '<option' + (ls.status === s ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select>' +
          '<input type="date" class="inp" id="lapDari" style="width:auto;height:38px" value="' + esc(ls.dari || '') + '" title="Dari"><input type="date" class="inp" id="lapSampai" style="width:auto;height:38px" value="' + esc(ls.sampai || '') + '" title="Sampai">' +
          '<button class="btn hijau kecil" data-lap-ekspor="xlsx" style="height:38px">' + ik('download', 's') + 'Unduh Excel</button><button class="btn primer kecil" data-lap-ekspor="pdf" style="height:38px">' + ik('file', 's') + 'Unduh PDF</button></div></div>' + Tabel.render(opsi);
        return opsi;
      };
      let opsiLap = gambarLap();
      Tabel.ikat(ctx, { get st() { return ls; }, get data() { return lap.baris; }, get kunci() { return 'id'; } }, () => { opsiLap = gambarLap(); });
      ctx.on('change', '#periode', (e) => { st.periode = e.target.value; Router.tampilkan({ pertahankan: true }); });
      ctx.on('change', '#lapJenis', (e) => { st.lap = e.target.value; st.lapSt = {}; Router.tampilkan({ pertahankan: true }); });
      ctx.on('change', '#lapStatus', (e) => { ls.status = e.target.value; ls.hal = 1; opsiLap = gambarLap(); });
      ctx.on('change', '#lapDari, #lapSampai', () => { ls.dari = $('#lapDari', ctx.el).value; ls.sampai = $('#lapSampai', ctx.el).value; ls.hal = 1; opsiLap = gambarLap(); });
      ctx.on('click', '[data-lap-ekspor]', (e, b) => Laporan.ekspor(st.lap, b.dataset.lapEkspor, { status: ls.status, dari: ls.dari, sampai: ls.sampai, q: HST.get('dashboard').q }, b));
      ctx.on('click', '[data-cepat]', (e, b) => Koleksi.form(b.dataset.cepat));
      ctx.on('click', '[data-png]', (e, b) => { const s = $('#' + b.dataset.png + ' svg', ctx.el); if (s) unduhGrafik(s, b.closest('.kartu').querySelector('h3').textContent); });
    });
  } });

/* ====================== PESANAN (kanban + panel detail) ====================== */
const KOLOM_PSN = ['Menunggu Review', 'Diproses', 'Testing', 'Selesai'];
const WARNA_PSN = { 'Menunggu Review': 'waspada', Diproses: 'info', Testing: 'kuning', Selesai: 'ok', Dibatalkan: 'bahaya' };
const Pesanan = {
  ubahStatus(r, status) {
    Data.ubahLokal('pesanan.list', {}, (d) => d.map((x) => x.id_pesanan === r.id_pesanan ? Object.assign({}, x, { status }) : x)); Router.segarkanDiam();      // optimistic
    return T('pesanan.ubah', { id: r.id_pesanan, status }, { sesudah: [['pesanan.list', {}]] }).then(() => UI.toast(r.kode_pesanan + ' → ' + status, 'ok'), (er) => { UI.galat(er); Router.segarkanDiam(); });
  },
  detail(r) {
    const tg = r.ringkas_tagihan;
    const l = UI.laci({ kepala: '<h2 style="font-size:20px;letter-spacing:.02em">' + esc(r.kode_pesanan) + '</h2><select class="inp" id="dStatus" style="width:auto;height:36px;font-weight:600">' + KOLOM_PSN.concat(['Dibatalkan']).map((s) => '<option' + (s === r.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select>',
      isi: '<div><div class="seksi-lbl">Pemesan & instansi</div><h3 style="font-size:17px">' + esc(r.nama_pemesan) + (r.instansi ? ' • ' + esc(r.instansi) : '') + '</h3><div class="baris" style="margin-top:10px">' +
        (r.kontak_wa ? '<a class="btn hijau kecil" href="' + waLink(r.kontak_wa, 'Halo ' + r.nama_pemesan + ', terkait pesanan ' + r.kode_pesanan + ': ') + '" target="_blank" rel="noopener">' + ik('chat', 's') + 'WhatsApp</a>' : '') +
        (r.kontak_email ? '<a class="btn kecil" href="mailto:' + esc(r.kontak_email) + '?subject=' + encodeURIComponent('Pesanan ' + r.kode_pesanan) + '">' + ik('mail', 's') + 'Email</a>' : '') + '<span class="muted kecil">' + esc([r.kontak_wa, r.kontak_email].filter(Boolean).join(' · ')) + '</span></div></div>' +
        '<div><div class="seksi-lbl">Kebutuhan aplikasi</div><h3 style="font-size:17px">' + esc(r.judul_kebutuhan) + '</h3><p class="muted" style="white-space:pre-wrap;margin-top:6px">' + esc(r.deskripsi) + '</p></div>' +
        '<div><div class="seksi-lbl">Catatan admin</div><textarea class="inp" id="dCatatan" rows="4" placeholder="Catatan internal…">' + esc(r.catatan_admin || '') + '</textarea><div class="baris antara" style="margin-top:8px"><label class="baris kecil"><input type="checkbox" class="cek" id="dKirim"> Sertakan catatan di notifikasi perubahan status</label><button class="btn primer kecil" id="dSimpan">Simpan catatan</button></div></div>' +
        '<div><div class="baris antara"><div class="seksi-lbl" style="margin:0">Tagihan</div><button class="btn kecil" id="dTerbit">' + ik('plus', 's') + 'Terbitkan tagihan</button></div>' +
        (tg ? '<p style="margin-top:8px">' + tg.n + ' tagihan · total ' + rupiah(tg.total) + ' · lunas ' + rupiah(tg.lunas) + ' <a href="#/tagihan?pesanan=' + encodeURIComponent(r.kode_pesanan) + '">Lihat</a></p>' : '<p class="muted" style="margin-top:8px">Belum ada tagihan.</p>') + '</div>' +
        '<div><div class="seksi-lbl">Riwayat aktivitas</div><div class="lini">' + (r.riwayat || []).slice().reverse().map((h) => '<div class="it"><div><b>' + esc(h.teks) + '</b><div class="muted kecil">' + esc(h.oleh || '') + ' • ' + tgl(h.t, true) + '</div></div></div>').join('') + '</div></div>' +
        (Sesi.sa() ? '<button class="btn bahaya" id="dHapus" style="justify-self:start">' + ik('trash', 's') + 'Hapus pesanan</button>' : '') });
    $('#dStatus', l.el).onchange = (e) => { const s = e.target.value; T('pesanan.ubah', { id: r.id_pesanan, status: s, catatan_admin: $('#dCatatan', l.el).value, kirimCatatan: $('#dKirim', l.el).checked }, { sesudah: [['pesanan.list', {}]] })
      .then(() => { UI.toast('Status: ' + s + ' · pemesan dinotifikasi', 'ok'); r.status = s; Router.segarkanDiam(); }, UI.galat); };
    $('#dSimpan', l.el).onclick = (e) => { const b = e.currentTarget; b.classList.add('sibuk'); T('pesanan.ubah', { id: r.id_pesanan, catatan_admin: $('#dCatatan', l.el).value }, { sesudah: [['pesanan.list', {}]] })
      .then(() => { b.classList.remove('sibuk'); UI.toast('Catatan disimpan', 'ok'); }, (er) => { b.classList.remove('sibuk'); UI.galat(er); }); };
    $('#dTerbit', l.el).onclick = () => Tagihan.formTerbit(r);
    const h = $('#dHapus', l.el); if (h) h.onclick = () => UI.konfirmasi('Hapus pesanan ' + r.kode_pesanan + '?', 'Tagihan yang belum lunas ikut terhapus.', 'Hapus', true).then((y) => y && T('pesanan.hapus', { id: r.id_pesanan }, { sesudah: [['pesanan.list', {}]] }).then(() => { l.tutup(); UI.toast('Pesanan dihapus', 'ok'); Router.segarkanDiam(); }, UI.galat));
  }
};
Router.daftar('pesanan', { judul: 'Pesanan Aplikasi', peran: STAF_R, kerangka: 'kanban', muat: () => [['pesanan.list', {}]],
  render(ctx) {
    return Q('pesanan.list', {}).then((data) => {
      if (ctx.basi()) return;
      const st = ctx.st; st.tampil = st.tampil || 'kanban';
      const q = String(st.q || '').toLowerCase(), rows = data.filter((r) => (!q || JSON.stringify(r).toLowerCase().indexOf(q) >= 0) && (st.batal || r.status !== 'Dibatalkan'));
      const kolom = KOLOM_PSN.concat(st.batal ? ['Dibatalkan'] : []);
      const kartu = (r) => '<div class="psn" draggable="true" data-psn="' + esc(r.id_pesanan) + '"><div class="baris antara"><span class="kode">' + esc(r.kode_pesanan) + '</span>' + (r.ringkas_tagihan ? '<span class="badge ' + (r.ringkas_tagihan.lunas >= r.ringkas_tagihan.total ? 'ok' : 'waspada') + '">' + ik('receipt', 's') + '</span>' : '') + '</div>' +
        '<span class="muted kecil">' + esc(r.nama_pemesan) + (r.instansi ? ' • ' + esc(r.instansi) : '') + '</span><span class="ttl">' + esc(r.judul_kebutuhan) + '</span>' +
        '<div class="kaki">' + (r.kontak_wa ? '<a class="bulat wa" href="' + waLink(r.kontak_wa) + '" target="_blank" rel="noopener" title="WhatsApp">' + ik('chat', 's') + '</a>' : '') + (r.kontak_email ? '<a class="bulat" href="mailto:' + esc(r.kontak_email) + '" title="Email">' + ik('mail', 's') + '</a>' : '') + '<small class="muted kanan">' + tgl(r.created_at) + '</small></div></div>';
      const opsiT = { id: 'psn', kolom: [{ k: 'kode_pesanan', label: 'Kode', render: (r) => '<b>' + esc(r.kode_pesanan) + '</b>' }, { k: 'nama_pemesan', label: 'Pemesan', render: (r) => esc(r.nama_pemesan) + '<div class="muted kecil">' + esc(r.instansi || '') + '</div>' },
        { k: 'judul_kebutuhan', label: 'Kebutuhan' }, { k: 'status', label: 'Status', render: (r) => UI.badgeStatus(r.status) }, { k: 'created_at', label: 'Tanggal', render: (r) => tgl(r.created_at) }], data: rows, st, kunci: 'id_pesanan', klik: Pesanan.detail };
      ctx.el.innerHTML = '<div class="hal-h"><div class="judul"><h1>Pesanan Aplikasi</h1><span class="badge">' + rows.length + ' pesanan</span></div><div class="baris"><label class="baris kecil"><input type="checkbox" class="cek" id="tBatal"' + (st.batal ? ' checked' : '') + '> Tampilkan dibatalkan</label>' +
        '<span class="grup-btn"><button data-tampil="kanban" class="' + (st.tampil === 'kanban' ? 'aktif' : '') + '">' + ik('grid', 's') + 'Kanban</button><button data-tampil="daftar" class="' + (st.tampil === 'daftar' ? 'aktif' : '') + '">' + ik('list', 's') + 'Daftar</button></span>' +
        '<button class="btn ikon" data-ekspor="xlsx" title="Unduh Excel">' + ik('download') + '</button><a class="btn primer" href="#/pesan">' + ik('plus', 's') + 'Catat pesanan</a></div></div>' +
        (st.tampil === 'kanban' ? '<div class="kanban">' + kolom.map((s) => { const isi = rows.filter((r) => r.status === s); return '<section class="kolom" data-kolom="' + esc(s) + '"><div class="kolom-h"><span class="badge titik ' + WARNA_PSN[s] + '">' + esc(s) + '</span><b class="muted">' + isi.length + '</b></div>' + isi.map(kartu).join('') + '</section>'; }).join('') + '</div>'
          : '<div id="tPsn">' + Tabel.render(opsiT) + '</div>');
      const cari = (id) => data.find((r) => r.id_pesanan === id);
      ctx.on('click', '.psn', (e, el) => { if (e.target.closest('a')) return; $$('.psn.aktif', ctx.el).forEach((x) => x.classList.remove('aktif')); el.classList.add('aktif'); Pesanan.detail(cari(el.dataset.psn)); });
      ctx.on('click', '[data-tampil]', (e, b) => { st.tampil = b.dataset.tampil; Router.tampilkan({ diam: true }); });
      ctx.on('change', '#tBatal', (e) => { st.batal = e.target.checked; Router.tampilkan({ diam: true }); });
      ctx.on('click', '[data-ekspor]', (e, b) => Laporan.ekspor('pesanan', 'xlsx', { q: st.q }, b));
      if (st.tampil === 'daftar') Tabel.ikat(ctx, opsiT, () => { $('#tPsn', ctx.el).innerHTML = Tabel.render(opsiT); });
      /* Seret kartu antar kolom = ubah status (optimistic) */
      let seret = null;
      ctx.on('dragstart', '.psn', (e, el) => { seret = el.dataset.psn; e.dataTransfer.effectAllowed = 'move'; });
      ctx.on('dragover', '.kolom', (e, k) => { e.preventDefault(); k.classList.add('over'); });
      ctx.on('dragleave', '.kolom', (e, k) => { if (!k.contains(e.relatedTarget)) k.classList.remove('over'); });
      ctx.on('drop', '.kolom', (e, k) => { e.preventDefault(); k.classList.remove('over'); const r = cari(seret); if (r && r.status !== k.dataset.kolom) Pesanan.ubahStatus(r, k.dataset.kolom); });
    });
  } });

/* ====================== TAMU: Beranda & Pesanan Saya ====================== */
Router.daftar('beranda-tamu', { judul: 'Beranda', peran: ['tamu'], muat: () => [['publik.katalog', {}]],
  render(ctx) {
    return KAT().then((k) => {
      const b = (Sesi.boot && Sesi.boot.badge) || {};
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>Halo, ' + esc((Sesi.me.nama || '').split(' ')[0]) + ' 👋</h1><p>Pantau pesanan, buat tiket bantuan, dan baca panduan dari sini.</p></div></div>' +
        '<div class="grid g3" style="margin-bottom:24px">' + [['pesanan-saya', 'Pesanan Saya', (b.pesanan || 0) + ' pesanan berjalan', 'clipboard', ''], ['helpdesk', 'Helpdesk', (b.tiket || 0) + ' tiket belum selesai', 'headset', 'biru'], ['panduan', 'Panduan', 'SOP & tutorial', 'book', 'hijau']].map((x) =>
          '<a class="kartu klik baris" href="#/' + x[0] + '" style="text-decoration:none;flex-wrap:nowrap"><span class="ikon-kotak ' + x[4] + '">' + ik(x[3]) + '</span><div style="flex:1"><h3>' + x[1] + '</h3><small class="muted">' + x[2] + '</small></div>' + ik('chev-r') + '</a>').join('') + '</div>' +
        '<div class="seksi-h"><h2>Produk</h2><a class="btn polos" href="#/produk">Semua produk ' + ik('chev-r', 's') + '</a></div><div class="grid g3">' + k.produk.slice(0, 6).map((p) => kartuProduk(p, k.jenis)).join('') + '</div>';
      ctx.on('click', '[data-detail]', (e, el) => { const p = k.produk.find((x) => x.id_app === el.dataset.detail); if (p) detailProduk(p, k.jenis); });
    });
  } });
Router.daftar('pesanan-saya', { judul: 'Pesanan Saya', peran: ['tamu'], muat: () => [['pesanan.mine', {}]],
  render(ctx) {
    return Q('pesanan.mine', {}).then((data) => {
      if (ctx.basi()) return;
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>Pesanan Saya</h1><p>Pesanan yang diajukan saat Anda masuk. Pesanan tanpa akun bisa dilacak di <a href="#/lacak">Lacak Pesanan</a>.</p></div><a class="btn primer" href="#/pesan">' + ik('plus', 's') + 'Ajukan pesanan</a></div>' +
        (data.length ? '<div class="tumpuk-l">' + data.map((p, i) => '<div class="kartu tumpuk" data-idx="' + i + '"><div class="baris antara"><div><span class="psn"><span class="kode">' + esc(p.kode_pesanan) + '</span></span><h2 style="font-size:18px;margin-top:4px">' + esc(p.judul_kebutuhan) + '</h2></div>' + UI.badgeStatus(p.status) + '</div>' +
          langkahHtml(p.status) + '<details><summary class="tebal" style="cursor:pointer">Tagihan & pembayaran (' + p.tagihan.length + ')</summary><div style="margin-top:10px" data-bayar="' + i + '">' + Bayar.html(p.tagihan, (Sesi.boot.setelan || {}).REKENING_INFO) + '</div></details></div>').join('') + '</div>'
          : '<div class="kartu">' + UI.kosong('Belum ada pesanan.', 'clipboard', '<a class="btn primer" href="#/pesan">Ajukan pesanan</a>') + '</div>');
      const pesananDari = (box) => data[+box.closest('[data-bayar]').dataset.bayar];
      Bayar.ikat(ctx, (d, box) => { const p = pesananDari(box); return T('tagihan.kirimBukti', Object.assign(d, { id_pesanan: p.id_pesanan })); },
        (grup, box) => { const p = pesananDari(box); return Q('kwitansi.publik', { id_pesanan: p.id_pesanan, grup }); });
    });
  } });

/* ====================== HELPDESK ====================== */
const Helpdesk = {
  buat() {
    return KAT().then((k) => UI.modal({ judul: 'Buat tiket bantuan', tombol: 'Kirim tiket',
      isi: Form.render([{ k: 'id_app', label: 'Aplikasi terkait', jenis: 'select', kosong: '— Pilih aplikasi —', opsi: k.produk.map((p) => [p.id_app, p.nama_app]) }, { k: 'prioritas', label: 'Prioritas', jenis: 'select', opsi: ['Rendah', 'Sedang', 'Tinggi'], awal: 'Sedang' },
        { k: 'subjek', label: 'Subjek', wajib: true, lebar: true, ph: 'Ringkas masalahnya' }, { k: 'pesan', label: 'Deskripsi', jenis: 'textarea', wajib: true, lebar: true, baris: 5, ph: 'Langkah yang dilakukan, pesan galat, dsb.' },
        { k: 'lampiran', label: 'Screenshot (opsional)', jenis: 'berkas', lebar: true }]),
      ok: (m) => { const d = Form.baca(m.b), f = $('input[type=file]', m.b).files[0]; return bacaBerkas(f).then((lampiran) => T('tiket.buat', Object.assign(d, { lampiran }), { sesudah: [['tiket.list', {}]] })).then((t) => { UI.toast('Tiket ' + t.id_tiket + ' terkirim', 'ok'); Router.segarkanDiam(); }); } }));
  },
  detail(t) {
    const staf = Sesi.staf(), file = (id) => id ? '<button class="btn kecil" data-lihat="' + esc(id) + '" style="margin-top:6px">' + ik('image', 's') + 'Lihat lampiran</button>' : '';
    const l = UI.laci({ kepala: '<div style="flex:1;min-width:0"><small class="muted">' + esc(t.id_tiket) + ' · ' + esc(t.nama_app || '-') + '</small><h2 style="font-size:18px">' + esc(t.subjek) + '</h2></div>' + UI.badgeStatus(t.status),
      isi: (staf ? '<div class="baris"><span class="avatar" style="width:34px;height:34px;font-size:12px">' + esc(inisial(t.nama_pengguna)) + '</span><div><b>' + esc(t.nama_pengguna) + '</b><div class="muted kecil">' + esc(t.email_pengguna || '') + '</div></div>' +
        (t.wa_pengguna ? '<a class="btn hijau kecil kanan" href="' + waLink(t.wa_pengguna) + '" target="_blank" rel="noopener">' + ik('chat', 's') + 'WA</a>' : '') + '</div>' : '') +
        '<div class="baris"><span class="badge ' + (t.prioritas === 'Tinggi' ? 'bahaya' : t.prioritas === 'Rendah' ? '' : 'waspada') + '">Prioritas ' + esc(t.prioritas) + '</span><small class="muted">Dibuat ' + tgl(t.created_at, true) + '</small></div>' +
        '<div class="pesan-thread">' + (t.riwayat || []).map((h) => '<div class="gelembung ' + (h.dari === 'admin' ? 'admin' : h.dari === 'sistem' ? 'sistem' : '') + '">' + (h.dari === 'sistem' ? '' : '<div class="meta">' + esc(h.oleh) + ' · ' + relatif(h.t) + '</div>') + esc(h.teks) + (h.file ? '<br>' + file(h.file) : '') + '</div>').join('') + '</div>' +
        '<form class="tumpuk" id="fBalas"><textarea class="inp" name="pesan" rows="3" placeholder="' + (staf ? 'Tulis balasan untuk pengguna…' : 'Tambahkan tanggapan…') + '"></textarea><div class="baris">' +
        (staf ? '<select class="inp" name="status" style="width:auto;height:40px"><option value="">Status tetap</option>' + ['Open', 'Proses', 'Solved'].map((s) => '<option>' + s + '</option>').join('') + '</select>' : '') +
        '<label class="btn kecil" style="height:40px">' + ik('upload', 's') + '<span id="nmLamp">Lampiran</span><input type="file" name="lampiran" accept="image/jpeg,image/png,application/pdf" hidden></label><button class="btn primer kanan" type="submit">' + ik('send', 's') + 'Kirim</button></div></form>' });
    l.el.addEventListener('click', (e) => { const b = e.target.closest('[data-lihat]'); if (b) UI.lihatBerkas(b.dataset.lihat); });
    $('[name=lampiran]', l.el).onchange = (e) => { $('#nmLamp', l.el).textContent = e.target.files[0] ? e.target.files[0].name.slice(0, 18) : 'Lampiran'; };
    $('#fBalas', l.el).onsubmit = (e) => {
      e.preventDefault(); const f = e.target, b = $('button[type=submit]', f), d = Form.baca(f), file = $('[name=lampiran]', f).files[0]; b.classList.add('sibuk');
      bacaBerkas(file).then((lampiran) => T('tiket.balas', { id: t.id_tiket, pesan: d.pesan, status: d.status, lampiran }, { sesudah: [['tiket.list', {}]] }))
        .then((baru) => { b.classList.remove('sibuk'); UI.toast('Terkirim', 'ok'); Router.segarkanDiam(); Helpdesk.detail(baru); }, (er) => { b.classList.remove('sibuk'); UI.galat(er); });
    };
  }
};
Router.daftar('helpdesk', { judul: 'Helpdesk', peran: ['superadmin', 'admin', 'tamu'], kerangka: 'tabel', muat: () => [['tiket.list', {}]],
  render(ctx) {
    return Q('tiket.list', {}).then((data) => {
      if (ctx.basi()) return;
      const st = ctx.st, staf = Sesi.staf(); st.f = st.f == null ? '' : st.f;
      const hitung = (s) => data.filter((t) => !s || t.status === s).length;
      const opsiT = { id: 'tiket', data, st, kunci: 'id_tiket', klik: Helpdesk.detail, saring: (t) => !st.f || t.status === st.f, kosong: 'Belum ada tiket.',
        kolom: [{ k: 'id_tiket', label: 'Kode', render: (t) => '<b>' + esc(t.id_tiket) + '</b>' }, { k: 'subjek', label: 'Subjek', render: (t) => esc(t.subjek) + '<div class="muted kecil">' + esc(t.nama_app || '') + '</div>' }]
          .concat(staf ? [{ k: 'nama_pengguna', label: 'Pengguna' }] : [])
          .concat([{ k: 'prioritas', label: 'Prioritas', render: (t) => '<span class="badge ' + (t.prioritas === 'Tinggi' ? 'bahaya' : t.prioritas === 'Rendah' ? '' : 'waspada') + '">' + esc(t.prioritas) + '</span>' }, { k: 'status', label: 'Status', render: (t) => UI.badgeStatus(t.status) }, { k: 'updated_at', label: 'Diperbarui', render: (t) => relatif(t.updated_at) }]) };
      ctx.el.innerHTML = '<div class="hal-h"><div class="judul"><h1>Helpdesk</h1><span class="badge">' + data.length + ' tiket</span></div>' + (!staf ? '<button class="btn primer" id="bBuat">' + ik('plus', 's') + 'Buat tiket</button>' : '') + '</div>' +
        '<div class="pil-grid" style="margin-bottom:16px">' + [['', 'Semua'], ['Open', 'Open'], ['Proses', 'Proses'], ['Solved', 'Solved']].map((x) => '<button class="chip' + (st.f === x[0] ? ' aktif' : '') + '" data-f="' + x[0] + '">' + x[1] + ' <b>' + hitung(x[0]) + '</b></button>').join('') + '</div><div id="tTiket">' + Tabel.render(opsiT) + '</div>';
      const g = () => { $('#tTiket', ctx.el).innerHTML = Tabel.render(opsiT); };
      Tabel.ikat(ctx, opsiT, g);
      ctx.on('click', '[data-f]', (e, b) => { st.f = b.dataset.f; st.hal = 1; $$('[data-f]', ctx.el).forEach((x) => x.classList.toggle('aktif', x === b)); g(); });
      ctx.on('click', '#bBuat', () => Helpdesk.buat());
    });
  } });

/* ====================== MANAJEMEN USER ====================== */
const Pengguna = {
  form(u) {
    const baru = !u; u = u || { role: 'admin', status: 'Aktif', auth_provider: 'password' };
    UI.modal({ judul: baru ? 'Tambah akun' : 'Ubah akun ' + u.nama, tombol: baru ? 'Buat akun' : 'Simpan',
      isi: Form.render([{ k: 'nama', label: 'Nama', wajib: true }, { k: 'role', label: 'Peran', jenis: 'select', opsi: [['admin', 'Admin'], ['superadmin', 'Superadmin'], ['tamu', 'Tamu berakun']] },
        { k: 'auth_provider', label: 'Cara masuk', jenis: 'select', opsi: [['password', 'Username + sandi'], ['google', 'Google'], ['keduanya', 'Google dan username']] }, { k: 'status', label: 'Status', jenis: 'select', opsi: ['Aktif', 'Nonaktif'] },
        { k: 'username', label: 'Username', ph: 'huruf kecil, mis. rina' }, { k: 'google_email', label: 'Email Google', jenis: 'email' }, { k: 'no_wa', label: 'No. WhatsApp', jenis: 'tel' },
        { k: 'sandi', label: baru ? 'Sandi awal' : 'Sandi baru (kosongkan bila tetap)', jenis: 'sandi', bantu: 'Minimal 8 karakter, huruf + angka. Simpan hash + salt, tidak pernah teks biasa.' }], u),
      ok: (m) => { const d = Form.baca(m.b), sandi = d.sandi; delete d.sandi; if (!baru) d.user_id = u.user_id;
        return T('user.simpan', { data: d, sandi }, { sesudah: [['user.list', {}]] }).then(() => { UI.toast('Akun disimpan', 'ok'); Router.segarkanDiam(); }); } });
  }
};
Router.daftar('pengguna', { judul: 'Manajemen User', peran: ['superadmin'], kerangka: 'tabel', muat: () => [['user.list', {}]],
  render(ctx) {
    return Q('user.list', {}).then((data) => {
      if (ctx.basi()) return;
      const st = ctx.st; st.f = st.f || '';
      const opsiT = { id: 'user', data, st, kunci: 'user_id', klik: Pengguna.form, saring: (u) => !st.f || u.role === st.f,
        kolom: [{ k: 'nama', label: 'Nama', render: (u) => '<div class="baris" style="flex-wrap:nowrap"><span class="avatar" style="width:34px;height:34px;font-size:12px">' + esc(inisial(u.nama)) + '</span><div><b>' + esc(u.nama) + '</b><div class="muted kecil">' + esc(u.username || u.google_email) + '</div></div></div>' },
          { k: 'role', label: 'Peran', render: (u) => '<span class="badge ' + (u.role === 'superadmin' ? 'kuning' : u.role === 'admin' ? 'info' : '') + '">' + esc(u.role) + '</span>' }, { k: 'auth_provider', label: 'Masuk via' },
          { k: 'status', label: 'Status', render: (u) => UI.badgeStatus(u.status) }, { k: 'last_login', label: 'Login terakhir', render: (u) => u.last_login ? relatif(u.last_login) : '-' },
          { k: 'aksi', label: '', urut: false, render: (u) => '<button class="btn polos ikon kecil" data-menu-u="' + esc(u.user_id) + '" aria-label="Menu">' + ik('more') + '</button>' }] };
      ctx.el.innerHTML = '<div class="hal-h"><div class="judul"><h1>Manajemen User</h1><span class="badge">' + data.length + ' akun</span></div><button class="btn primer" id="bTambahU">' + ik('plus', 's') + 'Tambah akun</button></div>' +
        '<div class="pil-grid" style="margin-bottom:16px">' + [['', 'Semua'], ['superadmin', 'Superadmin'], ['admin', 'Admin'], ['tamu', 'Tamu berakun']].map((x) => '<button class="chip' + (st.f === x[0] ? ' aktif' : '') + '" data-f="' + x[0] + '">' + x[1] + '</button>').join('') + '</div><div id="tUser">' + Tabel.render(opsiT) + '</div>' +
        '<p class="muted kecil" style="margin-top:12px">' + ik('shield', 's') + ' Akun Admin hanya dibuat dari sini. Tamu berakun terdaftar otomatis saat login Google pertama kali. Menonaktifkan akun langsung mengakhiri sesinya.</p>';
      const g = () => { $('#tUser', ctx.el).innerHTML = Tabel.render(opsiT); };
      Tabel.ikat(ctx, opsiT, g);
      ctx.on('click', '[data-f]', (e, b) => { st.f = b.dataset.f; $$('[data-f]', ctx.el).forEach((x) => x.classList.toggle('aktif', x === b)); g(); });
      ctx.on('click', '#bTambahU', () => Pengguna.form());
      ctx.on('click', '[data-menu-u]', (e, b) => { e.stopPropagation(); const u = data.find((x) => x.user_id === b.dataset.menuU);
        UI.menu(b, [{ label: 'Ubah', ikon: 'edit', fn: () => Pengguna.form(u) }, { label: 'Reset sandi', ikon: 'key', fn: () => UI.konfirmasi('Reset sandi ' + u.nama + '?', 'Sandi lama tidak berlaku dan sesi aktifnya berakhir.', 'Reset').then((y) => y && T('user.resetSandi', { id: u.user_id }).then((r) =>
          UI.modal({ judul: 'Sandi baru', ukuran: 'sempit', kaki: '<button class="btn primer" data-tutup>Selesai</button>', isi: '<p>' + esc(r.catatan) + '</p><div class="baris" style="margin-top:12px"><code class="prompt-isi" style="flex:1;max-height:none;font-size:16px">' + esc(r.sandi) + '</code><button class="btn" data-s>' + ik('copy', 's') + '</button></div>',
            siap: (m) => { $('[data-s]', m.el).onclick = () => salin(r.sandi, 'Sandi'); } }), UI.galat)) },
        '-', { label: 'Hapus akun', ikon: 'trash', bahaya: true, fn: () => UI.konfirmasi('Hapus akun ' + u.nama + '?', 'Akun dihapus permanen dari tab Users.', 'Hapus', true).then((y) => y && T('user.hapus', { id: u.user_id }, { sesudah: [['user.list', {}]] }).then(() => { UI.toast('Akun dihapus', 'ok'); Router.segarkanDiam(); }, UI.galat)) }]); });
    });
  } });

/* ====================== LOG AKTIVITAS ====================== */
Router.daftar('log', { judul: 'Log Aktivitas', peran: ['superadmin'], kerangka: 'tabel', muat: () => [['log.list', {}]],
  render(ctx) {
    return Q('log.list', {}).then((r) => {
      if (ctx.basi()) return;
      const st = ctx.st, data = r.data.map((x, i) => Object.assign({ id: i }, x)), modul = Array.from(new Set(data.map((x) => x.modul))).sort(); st.per = st.per || 25;
      const opsiT = { id: 'log', data, st, saring: (x) => (!st.m || x.modul === st.m) && (!st.dari || String(x.timestamp).slice(0, 10) >= st.dari) && (!st.sampai || String(x.timestamp).slice(0, 10) <= st.sampai),
        kolom: [{ k: 'timestamp', label: 'Waktu', render: (x) => '<span style="white-space:nowrap">' + tgl(x.timestamp, true) + '</span>' }, { k: 'nama', label: 'Pengguna', render: (x) => '<b>' + esc(x.nama) + '</b><div class="muted kecil">' + esc(x.role) + '</div>' },
          { k: 'aksi', label: 'Aksi', render: (x) => '<span class="tag">' + esc(x.aksi) + '</span>' }, { k: 'modul', label: 'Modul' }, { k: 'detail', label: 'Detail', render: (x) => '<span class="muted kecil">' + esc(x.detail) + '</span>' }] };
      ctx.el.innerHTML = '<div class="hal-h"><div class="judul"><h1>Log Aktivitas</h1><span class="badge">' + r.total + ' entri</span></div></div><div class="alat"><select class="inp" id="lM" style="width:auto;height:40px"><option value="">Semua modul</option>' +
        modul.map((m) => '<option' + (st.m === m ? ' selected' : '') + '>' + esc(m) + '</option>').join('') + '</select><input type="date" class="inp" id="lD" style="width:auto;height:40px" value="' + esc(st.dari || '') + '"><input type="date" class="inp" id="lS" style="width:auto;height:40px" value="' + esc(st.sampai || '') + '"></div><div id="tLog">' + Tabel.render(opsiT) + '</div>';
      const g = () => { $('#tLog', ctx.el).innerHTML = Tabel.render(opsiT); };
      Tabel.ikat(ctx, opsiT, g);
      ctx.on('change', '#lM, #lD, #lS', () => { st.m = $('#lM', ctx.el).value; st.dari = $('#lD', ctx.el).value; st.sampai = $('#lS', ctx.el).value; st.hal = 1; g(); });
    });
  } });

/* ====================== PROFIL (semua peran) ====================== */
const Akun = {
  profil() {
    const me = Sesi.me || {};
    if (me.darurat || me.id === 'darurat') return UI.toast('Akun darurat tidak punya profil. Gunakan resetAksesDarurat di editor untuk mengganti sandinya.');
    UI.modal({ judul: 'Profil & keamanan', tombol: 'Simpan', isi: Form.render([{ k: 'nama', label: 'Nama', wajib: true }, { k: 'no_wa', label: 'No. WhatsApp (untuk notifikasi)', jenis: 'tel' },
      { k: 'lama', label: 'Sandi lama', jenis: 'sandi', ac: 'current-password', bantu: 'Isi hanya bila ingin mengganti sandi.' }, { k: 'baru', label: 'Sandi baru', jenis: 'sandi', bantu: 'Minimal 8 karakter, huruf + angka.' }], { nama: me.nama, no_wa: me.no_wa }) +
      '<p class="muted kecil" style="margin-top:12px">Masuk sebagai <b>' + esc(me.email || me.username || '') + '</b> · peran ' + esc(me.role) + '</p>',
      ok: (m) => { const d = Form.baca(m.b);
        return T('auth.profil', { nama: d.nama, no_wa: d.no_wa }).then((p) => { Sesi.me = Object.assign(Sesi.me, p); localStorage.setItem('pad_me', JSON.stringify(Sesi.me)); })
          .then(() => d.baru ? T('auth.gantiSandi', { lama: d.lama, baru: d.baru }).then((r) => Sesi.simpanToken(r.token)) : null).then(() => { UI.toast('Profil disimpan', 'ok'); Shell.gambarUlang(); Router.tampilkan({ diam: true }); }); } });
  }
};
