/* =====================================================================
 * modul.js — Modul tambahan: Tagihan & Pembayaran (verifikasi 1 klik, kwitansi QR),
 * CRM Kontak (sinkron, tag, opt-out, cek WA, gabung duplikat, interaksi),
 * Notifikasi (saklar, matriks kejadian, antrean, Blast WA ber-batch), Pengaturan (umum, rahasia, sistem, migrasi).
 * ===================================================================== */
'use strict';
const tabHtml = (tabs, aktif) => '<div class="grup-btn" style="margin-bottom:18px;flex-wrap:wrap">' + tabs.map((t) => '<button data-tab="' + t[0] + '" class="' + (aktif === t[0] ? 'aktif' : '') + '">' + (t[2] ? ik(t[2], 's') : '') + t[1] + (t[3] ? ' <span class="hitung">' + t[3] + '</span>' : '') + '</button>').join('') + '</div>';

/* ====================== TAGIHAN & PEMBAYARAN ====================== */
const Tagihan = {
  formTerbit(pesanan) {
    const pilihPesanan = !pesanan, bulanOpsi = []; const d0 = new Date(); d0.setDate(1); d0.setMonth(d0.getMonth() - 2);
    for (let i = 0; i < 18; i++) { const d = new Date(d0); d.setMonth(d0.getMonth() + i); bulanOpsi.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); }
    const lanjut = (daftarPsn) => UI.modal({ judul: 'Terbitkan tagihan' + (pesanan ? ' · ' + pesanan.kode_pesanan : ''), ukuran: 'lebar', tombol: 'Terbitkan',
      isi: (pilihPesanan ? Form.render([{ k: 'id_pesanan', label: 'Pesanan', jenis: 'select', wajib: true, lebar: true, kosong: 'Pilih pesanan…', opsi: daftarPsn.filter((p) => p.status !== 'Dibatalkan').map((p) => [p.id_pesanan, p.kode_pesanan + ' · ' + p.nama_pemesan + ' · ' + p.judul_kebutuhan]) }]) + '<div style="height:14px"></div>' : '') +
        '<div class="grup-btn" style="margin-bottom:16px"><button type="button" data-jenis="Sekali" class="aktif">Sekali bayar (DP / pelunasan)</button><button type="button" data-jenis="Bulanan">Bulanan (maintenance / langganan)</button></div>' +
        Form.render([{ k: 'nama', label: 'Nama tagihan', wajib: true, ph: 'Mis. DP 50% Pembuatan Aplikasi' }, { k: 'jumlah', label: 'Jumlah per tagihan (Rp)', jenis: 'number', wajib: true, inputmode: 'numeric' }]) +
        '<div data-blok="Sekali" class="form-grid" style="margin-top:14px">' + Form.medan({ k: 'kode', label: 'Kode tagihan (unik per pesanan)', ph: 'DP / LUNAS / ADDON-1' }) + Form.medan({ k: 'jatuh_tempo', label: 'Jatuh tempo', jenis: 'date', wajib: true }) + '</div>' +
        '<div data-blok="Bulanan" hidden style="margin-top:14px"><div class="lbl-f" style="margin-bottom:8px">Pilih bulan (setiap bulan = 1 baris tagihan terpisah)</div><div class="pil-grid" id="pilBulan">' +
        bulanOpsi.map((b) => '<button type="button" class="chip" data-bln="' + b + '">' + bulanLbl(b, true) + '</button>').join('') + '</div><div class="form-grid" style="margin-top:14px">' + Form.medan({ k: 'hari_jatuh_tempo', label: 'Jatuh tempo tanggal', jenis: 'number', awal: 10, bantu: '1–28 setiap bulan' }) + '</div></div>' +
        '<div class="kartu rapat" style="margin-top:16px;background:#FAFAFB"><div class="lbl-f" style="margin-bottom:10px">Potongan / beasiswa (opsional)</div><div class="form-grid">' +
        Form.medan({ k: 'pot_tipe', label: 'Jenis potongan', jenis: 'select', opsi: [['', 'Tanpa potongan'], ['Persen', 'Persen (%)'], ['Nominal', 'Nominal (Rp)'], ['Gratis', 'Gratis']] }) + Form.medan({ k: 'pot_nilai', label: 'Nilai', jenis: 'number' }) +
        Form.medan({ k: 'pot_alasan', label: 'Alasan potongan', lebar: true }) + '</div></div>' + Form.medan({ k: 'keterangan', label: 'Keterangan', lebar: true }) +
        '<p class="muted kecil" style="margin-top:10px">Pemesan menerima 1 notifikasi berisi rincian semua tagihan yang terbit.</p>',
      siap: (m) => {
        m.jenis = 'Sekali';
        m.el.addEventListener('click', (e) => {
          const j = e.target.closest('[data-jenis]'); if (j) { m.jenis = j.dataset.jenis; $$('[data-jenis]', m.el).forEach((x) => x.classList.toggle('aktif', x === j)); $$('[data-blok]', m.el).forEach((b) => { b.hidden = b.dataset.blok !== m.jenis; }); }
          const b = e.target.closest('[data-bln]'); if (b) b.classList.toggle('aktif');
        });
      },
      ok: (m) => {
        const d = Form.baca(m.b), p = { id_pesanan: pesanan ? pesanan.id_pesanan : d.id_pesanan, jenis: m.jenis, nama: d.nama, jumlah: d.jumlah, keterangan: d.keterangan,
          potongan: d.pot_tipe ? { tipe: d.pot_tipe, nilai: d.pot_nilai, alasan: d.pot_alasan } : null };
        if (m.jenis === 'Sekali') { p.kode = d.kode; p.jatuh_tempo = d.jatuh_tempo; } else { p.bulan = $$('[data-bln].aktif', m.el).map((x) => x.dataset.bln); p.hari_jatuh_tempo = d.hari_jatuh_tempo; }
        return T('tagihan.terbit', p, { sesudah: [['tagihan.list', {}], ['pesanan.list', {}]] }).then((r) => { UI.toast(r.terbit + ' tagihan terbit' + (r.dilewati.length ? ' · ' + r.dilewati.length + ' dilewati (sudah ada)' : ''), 'ok'); Router.segarkanDiam(); });
      } });
    if (pilihPesanan) Q('pesanan.list', {}).then(lanjut, UI.galat); else lanjut([]);
  },
  koreksi(t) {
    UI.modal({ judul: 'Koreksi tagihan ' + t.id_tagihan, tombol: 'Simpan', isi: Form.render([{ k: 'nama', label: 'Nama tagihan', lebar: true }, { k: 'jumlah_asal', label: 'Jumlah asal (Rp)', jenis: 'number' }, { k: 'jatuh_tempo', label: 'Jatuh tempo', jenis: 'date' },
      { k: 'pot_tipe', label: 'Potongan', jenis: 'select', opsi: [['', 'Tetap seperti sebelumnya'], ['Persen', 'Persen (%)'], ['Nominal', 'Nominal (Rp)'], ['Gratis', 'Gratis']] }, { k: 'pot_nilai', label: 'Nilai potongan', jenis: 'number' }, { k: 'pot_alasan', label: 'Alasan', lebar: true }],
      { nama: t.nama_tagihan, jumlah_asal: t.jumlah_asal, jatuh_tempo: String(t.jatuh_tempo).slice(0, 10) }),
      ok: (m) => { const d = Form.baca(m.b); return T('tagihan.ubahNominal', { id: t.id_tagihan, nama: d.nama, jumlah_asal: d.jumlah_asal, jatuh_tempo: d.jatuh_tempo, potongan: d.pot_tipe ? { tipe: d.pot_tipe, nilai: d.pot_nilai, alasan: d.pot_alasan } : null }, { sesudah: [['tagihan.list', {}]] })
        .then(() => { UI.toast('Tagihan dikoreksi', 'ok'); Router.segarkanDiam(); }); } });
  },
  verifikasi(g, setuju) {
    const kirim = (catatan) => T('bayar.verifikasi', { grup: g.grup, setuju, catatan }, { sesudah: [['bayar.pending', {}], ['tagihan.list', {}]] }).then((r) => {
      UI.toast(setuju ? 'Diterima · kwitansi ' + r.no_kwitansi : 'Bukti ditolak, tagihan dibuka kembali', 'ok');
      if (Sesi.boot && Sesi.boot.badge) { Sesi.boot.badge.bayar = Math.max(0, (Sesi.boot.badge.bayar || 1) - 1); Shell.badge(); } Router.segarkanDiam();
    });
    if (setuju) { Data.ubahLokal('bayar.pending', {}, (d) => d.filter((x) => x.grup !== g.grup)); Router.segarkanDiam(); return kirim('').catch((er) => { UI.galat(er); Router.segarkanDiam(); }); }   // optimistic
    UI.modal({ judul: 'Tolak bukti ' + g.kode_pesanan, ukuran: 'sempit', tombol: 'Tolak bukti', isi: Form.render([{ k: 'catatan', label: 'Alasan penolakan (dikirim ke pemesan)', jenis: 'textarea', wajib: true, lebar: true, ph: 'Mis. bukti buram / nominal tidak sesuai' }]),
      ok: (m) => kirim(Form.baca(m.b).catatan) });
  }
};
Router.daftar('tagihan', { judul: 'Tagihan & Pembayaran', peran: STAF_R, kerangka: 'tabel', muat: () => [['bayar.pending', {}], ['tagihan.list', {}]],
  render(ctx) {
    const st = ctx.st; st.tab = st.tab || 'antrean'; if (ctx.q.pesanan) { st.tab = 'semua'; st.q = ctx.q.pesanan; }
    const minta = [['bayar.pending', {}], ['tagihan.list', {}]].concat(st.tab === 'riwayat' ? [['bayar.riwayat', {}]] : []);
    return Promise.all(minta.map((x) => Q(x[0], x[1]))).then(([pending, semua, riwayat]) => {
      if (ctx.basi()) return;
      const piutang = semua.filter((t) => ['Belum Bayar', 'Terlambat', 'Menunggu Verifikasi'].indexOf(t.status) >= 0).reduce((s, t) => s + t.jumlah, 0), telat = semua.filter((t) => t.status === 'Terlambat').length;
      let isi = '';
      if (st.tab === 'antrean') isi = pending.length ? '<div class="grid g2">' + pending.map((g) => '<div class="kartu tumpuk"><div class="baris antara"><div><span class="psn"><span class="kode">' + esc(g.kode_pesanan) + '</span></span><h3>' + esc(g.nama) + '</h3><small class="muted">' + esc(g.instansi || '') + '</small></div>' +
        '<div style="text-align:right"><div style="font-family:var(--f-judul);font-size:22px;font-weight:700">' + rupiah(g.total + g.kelebihan) + '</div>' + (g.kelebihan ? '<small class="muted">lebih ' + rupiah(g.kelebihan) + '</small>' : '') + '</div></div>' +
        '<div class="kecil">' + g.item.map((i) => '<div class="baris antara" style="padding:4px 0;border-top:1px solid var(--garis-2)"><span>' + esc(i.nama) + '</span><b>' + rupiah(i.jumlah) + '</b></div>').join('') + '</div>' +
        '<div class="muted kecil">' + esc([g.metode, g.no_referensi, g.nama_pengirim && 'a.n. ' + g.nama_pengirim, 'tgl ' + tgl(g.tanggal)].filter(Boolean).join(' · ')) + '</div>' +
        '<div class="baris"><button class="btn kecil" data-bukti="' + esc(g.file_id_bukti) + '">' + ik('image', 's') + 'Lihat bukti</button><button class="btn bahaya kecil kanan" data-tolak="' + esc(g.grup) + '">Tolak</button><button class="btn primer kecil" data-terima="' + esc(g.grup) + '">' + ik('check', 's') + 'Terima & terbitkan kwitansi</button></div></div>').join('') + '</div>'
        : '<div class="kartu">' + UI.kosong('Tidak ada bukti pembayaran yang menunggu verifikasi.', 'check-circle') + '</div>';
      const opsiS = { id: 'tg', data: semua, st, kunci: 'id_tagihan', pilih: true, saring: (t) => !st.fs || t.status === st.fs, kosong: 'Belum ada tagihan.',
        kolom: [{ k: 'kode_pesanan', label: 'Pesanan', render: (t) => '<b>' + esc(t.kode_pesanan) + '</b><div class="muted kecil">' + esc(t.nama_pemesan) + '</div>' }, { k: 'nama_tagihan', label: 'Tagihan', render: (t) => esc(t.nama_tagihan) + (t.potongan ? '<div class="muted kecil">potongan ' + rupiah(t.potongan) + '</div>' : '') },
          { k: 'jumlah', label: 'Jumlah', kelas: 'angka', render: (t) => rupiah(t.jumlah) }, { k: 'jatuh_tempo', label: 'Jatuh tempo', render: (t) => tgl(t.jatuh_tempo) }, { k: 'status', label: 'Status', render: (t) => UI.badgeStatus(t.status) },
          { k: 'aksi', label: '', urut: false, render: (t) => ['Belum Bayar', 'Terlambat', 'Gratis'].indexOf(t.status) >= 0 ? '<button class="btn polos kecil" data-koreksi="' + esc(t.id_tagihan) + '">' + ik('edit', 's') + '</button>' : '' }] };
      if (st.tab === 'semua') { const n = Tabel.terpilih(st).length; isi = '<div class="pil-grid" style="margin-bottom:14px">' + ['', 'Belum Bayar', 'Terlambat', 'Menunggu Verifikasi', 'Lunas', 'Gratis'].map((s) => '<button class="chip' + ((st.fs || '') === s ? ' aktif' : '') + '" data-fs="' + s + '">' + (s || 'Semua') + '</button>').join('') + '</div>' +
        (n ? '<div class="massal"><span class="n">' + n + ' dipilih</span><button class="btn polos kecil bahaya" data-batal-tg>' + ik('x', 's') + 'Batalkan terbit</button><button class="btn polos kecil kanan" data-batal-pilih>' + ik('x', 's') + '</button></div>' : '') + '<div id="tTg">' + Tabel.render(opsiS) + '</div>'; }
      if (st.tab === 'riwayat') isi = Tabel.render({ id: 'rw', data: riwayat, st: HST.get('tagihan-rw'), kunci: 'grup', kosong: 'Belum ada riwayat.', kolom: [{ k: 'grup', label: 'ID' }, { k: 'kode_pesanan', label: 'Pesanan', render: (g) => '<b>' + esc(g.kode_pesanan) + '</b><div class="muted kecil">' + esc(g.nama) + '</div>' },
        { k: 'total', label: 'Total', kelas: 'angka', render: (g) => rupiah(g.total + g.kelebihan) }, { k: 'status', label: 'Status', render: (g) => UI.badgeStatus(g.status) }, { k: 'verified_at', label: 'Diproses', render: (g) => tgl(g.verified_at, true) + '<div class="muted kecil">' + esc(g.verified_by) + '</div>' },
        { k: 'no_kwitansi', label: 'Kwitansi', render: (g) => g.no_kwitansi ? '<button class="btn kecil" data-kw="' + esc(g.grup) + '">' + ik('receipt', 's') + esc(g.no_kwitansi) + '</button>' : '<span class="muted kecil">' + esc(g.catatan || '-') + '</span>' }] });
      if (st.tab === 'pengingat') isi = '<div class="kartu tumpuk"><h3>Pengingat jatuh tempo</h3><p class="muted">Pemicu harian (06.00) mengirim pengingat H-3 dan H-0 otomatis lewat WhatsApp/email dan menandai tagihan lewat jatuh tempo sebagai Terlambat. Anda juga bisa menjalankannya sekarang.</p>' +
        '<div class="baris"><button class="btn" id="rPrat">' + ik('eye', 's') + 'Pratinjau hari ini</button><button class="btn primer" id="rJalan">' + ik('send', 's') + 'Kirim pengingat sekarang</button></div><div id="rHasil"></div></div>';
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>Tagihan & Pembayaran</h1><p>Piutang berjalan <b>' + rupiah(piutang) + '</b>' + (telat ? ' · <span style="color:var(--bahaya)">' + telat + ' terlambat</span>' : '') + '</p></div><button class="btn primer" id="bTerbit">' + ik('plus', 's') + 'Terbitkan tagihan</button></div>' +
        tabHtml([['antrean', 'Antrean verifikasi', 'check-circle', pending.length || ''], ['semua', 'Semua tagihan', 'receipt'], ['riwayat', 'Riwayat & kwitansi', 'history'], ['pengingat', 'Pengingat', 'bell']], st.tab) + isi;
      ctx.on('click', '[data-tab]', (e, b) => { st.tab = b.dataset.tab; Router.tampilkan({ pertahankan: true }); });
      ctx.on('click', '#bTerbit', () => Tagihan.formTerbit());
      ctx.on('click', '[data-bukti]', (e, b) => UI.lihatBerkas(b.dataset.bukti));
      ctx.on('click', '[data-terima]', (e, b) => Tagihan.verifikasi(pending.find((g) => g.grup === b.dataset.terima), true));
      ctx.on('click', '[data-tolak]', (e, b) => Tagihan.verifikasi(pending.find((g) => g.grup === b.dataset.tolak), false));
      ctx.on('click', '[data-koreksi]', (e, b) => Tagihan.koreksi(semua.find((t) => t.id_tagihan === b.dataset.koreksi)));
      ctx.on('click', '[data-kw]', (e, b) => { b.classList.add('sibuk'); Q('kwitansi.data', { grup: b.dataset.kw }).then((g) => { b.classList.remove('sibuk'); Kwitansi.cetak(g); }, (er) => { b.classList.remove('sibuk'); UI.galat(er); }); });
      ctx.on('click', '[data-fs]', (e, b) => { st.fs = b.dataset.fs; st.hal = 1; Router.tampilkan({ diam: true }); });
      ctx.on('click', '[data-batal-pilih]', () => { st.pilih = {}; Router.tampilkan({ diam: true }); });
      ctx.on('click', '[data-batal-tg]', () => { const ids = Tabel.terpilih(st); UI.konfirmasi('Batalkan ' + ids.length + ' tagihan?', 'Hanya tagihan yang belum dibayar & belum ada bukti masuk yang dibatalkan.', 'Batalkan', true).then((y) => y && T('tagihan.batal', { ids }, { sesudah: [['tagihan.list', {}]] })
        .then((r) => { st.pilih = {}; UI.toast(r.dibatalkan + ' dibatalkan' + (r.ditolak.length ? ', ' + r.ditolak.length + ' tidak bisa (sudah dibayar)' : ''), 'ok'); Router.segarkanDiam(); }, UI.galat)); });
      if (st.tab === 'semua') Tabel.ikat(ctx, opsiS, () => Router.tampilkan({ diam: true }));
      if (st.tab === 'riwayat') Tabel.ikat(ctx, { st: HST.get('tagihan-rw'), data: riwayat, kunci: 'grup' }, () => Router.tampilkan({ diam: true }));
      ctx.on('click', '#rPrat', () => Q('reminder.pratinjau', {}, { paksa: true }).then((d) => { $('#rHasil', ctx.el).innerHTML = d.length ? '<table class="tabel">' + d.map((x) => '<tr><td>' + esc(x.jenis) + '</td><td>' + esc(x.kode) + '</td><td>' + esc(x.nama) + '</td><td class="angka">' + rupiah(x.jumlah) + '</td></tr>').join('') + '</table>' : '<p class="muted">Tidak ada pengingat yang perlu dikirim hari ini.</p>'; }, UI.galat));
      ctx.on('click', '#rJalan', (e, b) => { b.classList.add('sibuk'); T('reminder.jalankan', {}).then((r) => { b.classList.remove('sibuk'); UI.toast(r.dikirim + ' pengingat masuk antrean', 'ok'); }, (er) => { b.classList.remove('sibuk'); UI.galat(er); }); });
    });
  } });

/* ====================== CRM KONTAK ====================== */
const CRM = {
  form(k) {
    const baru = !k; k = k || { segmen: 'Manual', opt_out: 'TIDAK' };
    UI.modal({ judul: baru ? 'Tambah kontak' : 'Ubah kontak', tombol: 'Simpan', isi: Form.render([{ k: 'nama', label: 'Nama', wajib: true }, { k: 'segmen', label: 'Segmen', jenis: 'select', opsi: ['Pemesan', 'Tamu Berakun', 'Calon Klien', 'Mitra', 'Manual'] },
      { k: 'no_wa', label: 'WhatsApp', jenis: 'tel', ph: '08…' }, { k: 'email', label: 'Email', jenis: 'email' }, { k: 'tag', label: 'Tag (pisahkan koma)', lebar: true, ph: 'vip, sekolah, 2026' },
      { k: 'opt_out', label: 'Opt-out', jenis: 'select', opsi: [['TIDAK', 'Boleh menerima blast'], ['YA', 'Opt-out (tidak menerima blast)']] }, { k: 'catatan', label: 'Catatan', jenis: 'textarea', lebar: true }], k),
      ok: (m) => { const d = Form.baca(m.b); if (!baru) d.id_kontak = k.id_kontak; return T('crm.simpan', { data: d }, { sesudah: [['crm.list', {}]] }).then(() => { UI.toast('Kontak disimpan', 'ok'); Router.segarkanDiam(); }); } });
  },
  detail(k) {
    const l = UI.laci({ kepala: '<span class="avatar">' + esc(inisial(k.nama)) + '</span><div style="flex:1;min-width:0"><h2 style="font-size:18px">' + esc(k.nama) + '</h2><small class="muted">' + esc(k.segmen) + ' · ' + esc(k.sumber) + '</small></div>',
      isi: '<div class="baris">' + (k.no_wa ? '<a class="btn hijau kecil" href="' + waLink(k.no_wa) + '" target="_blank" rel="noopener">' + ik('chat', 's') + esc(k.no_wa) + '</a>' : '') + (k.email ? '<a class="btn kecil" href="mailto:' + esc(k.email) + '">' + ik('mail', 's') + esc(k.email) + '</a>' : '') + '<button class="btn kecil" data-ubah>' + ik('edit', 's') + 'Ubah</button></div>' +
        '<div class="baris">' + UI.badgeStatus(k.status_wa) + (String(k.opt_out) === 'YA' ? '<span class="badge bahaya">Opt-out</span>' : '') + String(k.tag || '').split(',').filter((t) => t.trim()).map((t) => '<span class="tag">#' + esc(t.trim()) + '</span>').join('') + '</div>' +
        (k.info ? '<p class="muted kecil">' + esc(k.info) + '</p>' : '') + (k.catatan ? '<div><div class="seksi-lbl">Catatan</div><p style="white-space:pre-wrap">' + esc(k.catatan) + '</p></div>' : '') +
        '<form class="kartu rapat tumpuk" id="fInt"><div class="seksi-lbl" style="margin:0">Catat interaksi</div><div class="baris"><select class="inp" name="kanal" style="width:auto;height:38px"><option>Telepon</option><option>WA</option><option>EMAIL</option><option>Kunjungan</option><option>Rapat</option></select>' +
        '<select class="inp" name="arah" style="width:auto;height:38px"><option>Keluar</option><option>Masuk</option></select></div><textarea class="inp" name="ringkasan" rows="2" placeholder="Ringkasan…"></textarea><button class="btn primer kecil" style="justify-self:end" type="submit">Simpan</button></form>' +
        '<div><div class="seksi-lbl">Riwayat interaksi (' + (k.jumlah_pesan || 0) + ' pesan terkirim)</div><div id="lInt"><div class="skel" style="height:80px"></div></div></div>' });
    const muat = (paksa) => Q('crm.interaksi', { id: k.id_kontak }, { paksa }).then((d) => { const w = $('#lInt', l.el); if (w) w.innerHTML = d.length ? '<div class="lini">' + d.map((i) => '<div class="it"><div><b>' + esc(i.kanal) + ' · ' + esc(i.arah) + '</b> ' + esc(i.ringkasan) + '<div class="muted kecil">' + esc(i.oleh) + ' • ' + tgl(i.tanggal, true) + '</div></div></div>').join('') + '</div>' : '<p class="muted">Belum ada interaksi.</p>'; }, UI.galat);
    muat();
    $('[data-ubah]', l.el).onclick = () => { l.tutup(); CRM.form(k); };
    $('#fInt', l.el).onsubmit = (e) => { e.preventDefault(); const d = Form.baca(e.target); T('crm.catat', Object.assign(d, { id: k.id_kontak })).then(() => { e.target.reset(); UI.toast('Interaksi dicatat', 'ok'); muat(true); }, UI.galat); };
  }
};
Router.daftar('crm', { judul: 'CRM Kontak', peran: STAF_R, kerangka: 'tabel', muat: () => [['crm.list', {}]],
  render(ctx) {
    return Q('crm.list', {}).then((data) => {
      if (ctx.basi()) return;
      const st = ctx.st, segmen = Array.from(new Set(data.map((k) => k.segmen).filter(Boolean)));
      const opsiT = { id: 'crm', data, st, kunci: 'id_kontak', pilih: true, klik: CRM.detail, kosong: 'Belum ada kontak. Klik Sinkronkan untuk menarik dari pesanan & tamu.',
        saring: (k) => (!st.seg || k.segmen === st.seg) && (!st.wa || (st.wa === 'belum' ? !k.status_wa : k.status_wa === st.wa)) && (!st.dup || k.duplikat) && (!st.oo || String(k.opt_out) === 'YA'),
        kolom: [{ k: 'nama', label: 'Nama', render: (k) => '<b>' + esc(k.nama) + '</b>' + (k.duplikat ? ' <span class="badge waspada">duplikat?</span>' : '') + '<div class="muted kecil">' + esc(k.info || '') + '</div>' },
          { k: 'no_wa', label: 'Kontak', render: (k) => esc(k.no_wa || '') + '<div class="muted kecil">' + esc(k.email || '') + '</div>' }, { k: 'segmen', label: 'Segmen' },
          { k: 'tag', label: 'Tag', render: (k) => String(k.tag || '').split(',').filter((t) => t.trim()).map((t) => '<span class="tag">' + esc(t.trim()) + '</span>').join(' ') },
          { k: 'status_wa', label: 'WA', render: (k) => k.status_wa ? UI.badgeStatus(k.status_wa) : '<span class="muted kecil">belum dicek</span>' }, { k: 'opt_out', label: 'Opt-out', render: (k) => String(k.opt_out) === 'YA' ? '<span class="badge bahaya">Ya</span>' : '' },
          { k: 'terakhir_dihubungi', label: 'Terakhir', render: (k) => k.terakhir_dihubungi ? relatif(k.terakhir_dihubungi) : '-' }] };
      const n = Tabel.terpilih(st).length;
      ctx.el.innerHTML = '<div class="hal-h"><div class="judul"><h1>CRM Kontak</h1><span class="badge">' + data.length + ' kontak</span></div><div class="baris"><button class="btn" id="bSync">' + ik('refresh', 's') + 'Sinkronkan</button><button class="btn" id="bCekWa">' + ik('check-circle', 's') + 'Cek WA</button>' +
        '<button class="btn primer" id="bTambahK">' + ik('plus', 's') + 'Tambah kontak</button></div></div><div class="alat"><select class="inp" data-fc="seg" style="width:auto;height:40px"><option value="">Semua segmen</option>' + segmen.map((s) => '<option' + (st.seg === s ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select>' +
        '<select class="inp" data-fc="wa" style="width:auto;height:40px"><option value="">Status WA: semua</option><option value="Terdaftar"' + (st.wa === 'Terdaftar' ? ' selected' : '') + '>Terdaftar</option><option value="Tidak Terdaftar"' + (st.wa === 'Tidak Terdaftar' ? ' selected' : '') + '>Tidak terdaftar</option><option value="belum"' + (st.wa === 'belum' ? ' selected' : '') + '>Belum dicek</option></select>' +
        '<label class="baris kecil"><input type="checkbox" class="cek" data-fc="dup"' + (st.dup ? ' checked' : '') + '> Hanya duplikat</label><label class="baris kecil"><input type="checkbox" class="cek" data-fc="oo"' + (st.oo ? ' checked' : '') + '> Hanya opt-out</label></div>' +
        (n ? '<div class="massal"><span class="n">' + n + ' dipilih</span><button class="btn polos kecil" data-km="tag">' + ik('tag', 's') + 'Tambah tag</button><button class="btn polos kecil" data-km="optout">Opt-out</button><button class="btn polos kecil" data-km="optin">Opt-in</button>' +
          '<button class="btn polos kecil" data-km="cek">Cek WA</button>' + (n >= 2 ? '<button class="btn polos kecil" data-km="gabung">' + ik('merge', 's') + 'Gabung</button>' : '') + (Sesi.sa() ? '<button class="btn polos kecil" data-km="blast">' + ik('send', 's') + 'Blast WA</button><button class="btn polos kecil bahaya" data-km="hapus">' + ik('trash', 's') + 'Hapus</button>' : '') +
          '<button class="btn polos kecil kanan" data-km="batal">' + ik('x', 's') + '</button></div>' : '') + '<div id="tCrm">' + Tabel.render(opsiT) + '</div>';
      Tabel.ikat(ctx, opsiT, () => Router.tampilkan({ diam: true }));
      ctx.on('change', '[data-fc]', (e, el) => { st[el.dataset.fc] = el.type === 'checkbox' ? el.checked : el.value; st.hal = 1; Router.tampilkan({ diam: true }); });
      ctx.on('click', '#bTambahK', () => CRM.form());
      ctx.on('click', '#bSync', (e, b) => { b.classList.add('sibuk'); T('crm.sync', {}, { sesudah: [['crm.list', {}]] }).then((r) => { b.classList.remove('sibuk'); UI.toast('Sinkron: ' + r.baru + ' baru, ' + r.ubah + ' diperbarui', 'ok'); Router.segarkanDiam(); }, (er) => { b.classList.remove('sibuk'); UI.galat(er); }); });
      const cekWa = (ids, b) => { if (b) b.classList.add('sibuk'); return T('wa.cek', { ids }, { sesudah: [['crm.list', {}]] }).then((r) => { if (b) b.classList.remove('sibuk'); UI.toast(r.dicek + ' nomor dicek (maks. 50 per klik)', 'ok'); Router.segarkanDiam(); }, (er) => { if (b) b.classList.remove('sibuk'); UI.galat(er); }); };
      ctx.on('click', '#bCekWa', (e, b) => cekWa(null, b));
      ctx.on('click', '[data-km]', (e, b) => {
        const ids = Tabel.terpilih(st), a = b.dataset.km, sel = () => { st.pilih = {}; };
        if (a === 'batal') { sel(); return Router.tampilkan({ diam: true }); }
        if (a === 'cek') { sel(); return cekWa(ids, b); }
        if (a === 'tag') return UI.modal({ judul: 'Tambah tag ke ' + ids.length + ' kontak', ukuran: 'sempit', tombol: 'Tambahkan', isi: Form.render([{ k: 'tag', label: 'Tag', wajib: true, lebar: true }]), ok: (m) => T('crm.massal', { ids, tag: Form.baca(m.b).tag }, { sesudah: [['crm.list', {}]] }).then(() => { sel(); Router.segarkanDiam(); }) });
        if (a === 'optout' || a === 'optin') return T('crm.massal', { ids, opt_out: a === 'optout' ? 'YA' : 'TIDAK' }, { sesudah: [['crm.list', {}]] }).then(() => { sel(); UI.toast('Diperbarui', 'ok'); Router.segarkanDiam(); }, UI.galat);
        if (a === 'gabung') { const k = data.filter((x) => ids.indexOf(x.id_kontak) >= 0); return UI.modal({ judul: 'Gabung ' + k.length + ' kontak', tombol: 'Gabungkan', isi: '<p class="muted" style="margin-bottom:12px">Pilih kontak utama. Tag, catatan, dan jumlah pesan digabung; opt-out tetap dihormati. Kontak lain dihapus.</p>' +
          Form.render([{ k: 'utama', label: 'Kontak utama', jenis: 'select', lebar: true, opsi: k.map((x) => [x.id_kontak, x.nama + ' · ' + (x.no_wa || x.email)]) }]),
          ok: (m) => { const u = Form.baca(m.b).utama; return T('crm.gabung', { utama: u, lain: ids.filter((i) => i !== u) }, { sesudah: [['crm.list', {}]] }).then(() => { sel(); UI.toast('Kontak digabung', 'ok'); Router.segarkanDiam(); }); } }); }
        if (a === 'blast') return Notif.formBlast({ ids });
        if (a === 'hapus') return UI.konfirmasi('Hapus ' + ids.length + ' kontak?', 'Riwayat interaksi tetap tersimpan di sheet.', 'Hapus', true).then((y) => y && T('crm.hapus', { ids }, { sesudah: [['crm.list', {}]] }).then(() => { sel(); Router.segarkanDiam(); }, UI.galat));
      });
    });
  } });

/* ====================== NOTIFIKASI & BLAST WA (Superadmin) ====================== */
const Notif = {
  formBlast(sasaranAwal) {
    sasaranAwal = sasaranAwal || {};
    UI.modal({ judul: 'Blast WhatsApp', ukuran: 'lebar', tombol: 'Mulai blast', isi: Form.render([{ k: 'judul', label: 'Judul kampanye', wajib: true, lebar: true },
      { k: 'pesan', label: 'Pesan', jenis: 'textarea', wajib: true, lebar: true, baris: 6, bantu: 'Gunakan {nama} untuk nama penerima. *teks* = tebal di WhatsApp.' },
      { k: 'segmen', label: 'Segmen', jenis: 'select', kosong: 'Semua segmen', opsi: ['Pemesan', 'Tamu Berakun', 'Calon Klien', 'Mitra', 'Manual'] }, { k: 'tag', label: 'Tag (opsional)' },
      { k: 'ukuran_batch', label: 'Ukuran batch per menit', jenis: 'select', opsi: [['10', '10 pesan'], ['20', '20 pesan'], ['50', '50 pesan']], awal: '20' }, { k: 'jeda', label: 'Jeda acak antar pesan (detik)', awal: '3-8', bantu: 'Mis. 3-8. Melindungi nomor dari pemblokiran.' }]) +
      (sasaranAwal.ids ? '<p class="badge info" style="margin-top:12px">' + sasaranAwal.ids.length + ' kontak terpilih dari CRM (segmen & tag diabaikan)</p>' : '') + '<div class="kartu rapat" id="pratBlast" style="margin-top:14px;background:#FAFAFB"><button type="button" class="btn kecil" id="bPrat">' + ik('eye', 's') + 'Hitung penerima</button></div>' +
      '<p class="muted kecil" style="margin-top:10px">Kontak opt-out, nomor tidak valid, dan nomor tidak terdaftar WhatsApp otomatis dikecualikan.</p>',
      siap: (m) => { $('#bPrat', m.el).onclick = () => { const d = Form.baca(m.b); Q('blast.pratinjau', { sasaran: Object.assign({ segmen: d.segmen, tag: d.tag }, sasaranAwal) }, { paksa: true }).then((r) => {
        $('#pratBlast', m.el).innerHTML = '<b>' + r.total + ' penerima</b>' + (r.contoh.length ? '<div class="muted kecil">' + r.contoh.map(esc).join(' · ') + (r.total > 5 ? ' …' : '') + '</div>' : ''); }, UI.galat); }; },
      ok: (m) => { const d = Form.baca(m.b); return T('blast.buat', { judul: d.judul, pesan: d.pesan, sasaran: Object.assign({ segmen: d.segmen, tag: d.tag }, sasaranAwal), ukuran_batch: d.ukuran_batch, jeda: d.jeda }, { sesudah: [['blast.list', {}]] })
        .then((r) => { UI.toast('Blast ' + r.id_blast + ': ' + r.total + ' pesan masuk antrean', 'ok'); Router.segarkanDiam(); }); } });
  },
  template(kode, ev, matriks, simpan) {
    UI.modal({ judul: 'Template: ' + ev.label, ukuran: 'lebar', tombol: 'Simpan template', isi: Form.render([{ k: 'subjek', label: 'Subjek email', lebar: true }, { k: 'pesan', label: 'Isi pesan', jenis: 'textarea', lebar: true, baris: 8, bantu: 'Variabel: {nama} {kode} {status} {link} {portal} {jumlah} {catatan} … sesuai kejadian.' }], ev),
      ok: (m) => { const d = Form.baca(m.b); matriks[kode] = Object.assign({}, matriks[kode], d); return simpan(); } });
  }
};
Router.daftar('notifikasi', { judul: 'Notifikasi & Blast WA', peran: ['superadmin'], kerangka: 'tabel', muat: () => [['pengaturan.get', {}], ['blast.list', {}]],
  render(ctx) {
    const st = ctx.st; st.tab = st.tab || 'saklar';
    return Promise.all([Q('pengaturan.get', {}, { ttl: 5000 }), Q('blast.list', {})].concat(st.tab === 'antrean' ? [Q('antrian.list', {}, { ttl: 5000 })] : [])).then(([pg, blast, antre]) => {
      if (ctx.basi()) return;
      const nilai = pg.nilai, matriks = JSON.parse(JSON.stringify(pg.matriks)), adaToken = pg.rahasia.FONNTE_TOKEN.ada;
      const simpanM = () => T('pengaturan.simpan', { matriks: Object.keys(matriks).reduce((o, k) => { o[k] = { wa: matriks[k].wa, email: matriks[k].email, subjek: matriks[k].subjek, pesan: matriks[k].pesan }; return o; }, {}) }, { sesudah: [['pengaturan.get', {}]] }).then(() => { UI.toast('Pengaturan notifikasi disimpan', 'ok'); Router.segarkanDiam(); });
      let isi = '';
      if (st.tab === 'saklar') isi = '<div class="grid g2" style="margin-bottom:16px">' +
        '<div class="kartu baris antara"><div class="baris"><span class="ikon-kotak hijau">' + ik('chat') + '</span><div><h3>WhatsApp (Fonnte)</h3><small class="muted">' + (adaToken ? 'Token ' + esc(pg.rahasia.FONNTE_TOKEN.tersamar) : 'Token belum diisi — <a href="#/pengaturan">isi di Pengaturan</a>') + '</small></div></div><label class="saklar"><input type="checkbox" data-saklar="NOTIF_WA_AKTIF"' + (nilai.NOTIF_WA_AKTIF.nilai === 'ya' ? ' checked' : '') + '><span></span></label></div>' +
        '<div class="kartu baris antara"><div class="baris"><span class="ikon-kotak biru">' + ik('mail') + '</span><div><h3>Email (Gmail)</h3><small class="muted">Sisa kuota hari ini: ' + pg.kuotaEmail + '</small></div></div><label class="saklar"><input type="checkbox" data-saklar="NOTIF_EMAIL_AKTIF"' + (nilai.NOTIF_EMAIL_AKTIF.nilai !== 'tidak' ? ' checked' : '') + '><span></span></label></div></div>' +
        '<div class="kartu"><div class="kartu-h"><div><h3>Matriks kejadian</h3><p class="muted kecil">Saklar kanal di atas harus aktif agar kejadian terkirim.</p></div></div><div class="tabel-wrap"><table class="tabel"><thead><tr><th>Kejadian</th><th>WA</th><th>Email</th><th></th></tr></thead><tbody>' +
        Object.keys(matriks).map((k) => '<tr><td><b>' + esc(matriks[k].label) + '</b><div class="muted kecil potong" style="max-width:420px">' + esc(matriks[k].pesan.split('\n')[0]) + '</div></td><td><input type="checkbox" class="cek" data-mx="' + k + ':wa"' + (matriks[k].wa ? ' checked' : '') + '></td>' +
          '<td><input type="checkbox" class="cek" data-mx="' + k + ':email"' + (matriks[k].email ? ' checked' : '') + '></td><td><button class="btn polos kecil" data-tpl="' + k + '">' + ik('edit', 's') + 'Template</button></td></tr>').join('') + '</tbody></table></div>' +
        '<div class="baris" style="margin-top:14px"><button class="btn primer" id="bSimpanM">Simpan matriks</button><span class="kanan baris"><input class="inp" id="ujiTujuan" placeholder="08… atau email" style="width:220px;height:40px"><button class="btn" id="bUji">' + ik('send', 's') + 'Uji kirim</button></span></div></div>';
      if (st.tab === 'antrean') isi = '<div class="baris" style="margin-bottom:14px">' + Object.keys(pg.antrean).map((s) => UI.badgeStatus(s).replace('</span>', ': ' + pg.antrean[s] + '</span>')).join('') + '<button class="btn primer kecil kanan" id="bKuras">' + ik('send', 's') + 'Kirim antrean sekarang</button></div>' +
        Tabel.render({ id: 'ant', data: antre || [], st: HST.get('ant'), kunci: 'id_antrian', kosong: 'Antrean kosong.', kolom: [{ k: 'dibuat_pada', label: 'Waktu', render: (r) => tgl(r.dibuat_pada, true) }, { k: 'kanal', label: 'Kanal' }, { k: 'tujuan', label: 'Tujuan', render: (r) => esc(r.nama_penerima) + '<div class="muted kecil">' + esc(r.tujuan) + '</div>' },
          { k: 'event', label: 'Kejadian' }, { k: 'status', label: 'Status', render: (r) => UI.badgeStatus(r.status) + (r.status === 'Gagal' ? ' <button class="btn polos kecil" data-ulang="' + esc(r.id_antrian) + '">Ulang</button>' : '') }, { k: 'respon', label: 'Respons', render: (r) => '<span class="muted kecil">' + esc(r.respon) + '</span>' }] });
      if (st.tab === 'blast') isi = '<div class="baris" style="margin-bottom:14px"><p class="muted">Blast dikirim bertahap oleh pemicu 1 menit sesuai ukuran batch.</p><button class="btn primer kanan" id="bBlast"' + (adaToken ? '' : ' disabled title="Isi token Fonnte dulu"') + '>' + ik('send', 's') + 'Blast baru</button></div>' +
        (blast.length ? '<div class="grid g2">' + blast.map((b) => { const t = Number(b.total) || 1, sel = Number(b.terkirim) + Number(b.gagal); return '<div class="kartu tumpuk"><div class="baris antara"><div><small class="muted">' + esc(b.id_blast) + ' · ' + tgl(b.tanggal, true) + '</small><h3>' + esc(b.judul) + '</h3></div>' + UI.badgeStatus(b.status) + '</div>' +
          '<div style="height:8px;background:#EEF0F3;border-radius:99px;overflow:hidden"><div style="height:100%;width:' + Math.round(sel / t * 100) + '%;background:var(--ok)"></div></div><div class="baris antara kecil"><span>' + b.terkirim + ' terkirim · ' + b.gagal + ' gagal · ' + b.total + ' total</span><span class="muted">batch ' + esc(b.ukuran_batch) + ' · jeda ' + esc(b.jeda_detik) + ' dtk</span></div>' +
          (b.status === 'Berjalan' ? '<button class="btn bahaya kecil" data-henti="' + esc(b.id_blast) + '">Hentikan</button>' : '') + '</div>'; }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Belum ada blast.', 'send') + '</div>');
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>Notifikasi & Blast WA</h1><p>Semua pesan masuk antrean lalu dikirim di latar, sehingga aplikasi tetap cepat.</p></div></div>' + tabHtml([['saklar', 'Saklar & template', 'settings'], ['antrean', 'Antrean', 'list', pg.antrean.Antri || ''], ['blast', 'Blast WA', 'send']], st.tab) + isi;
      ctx.on('click', '[data-tab]', (e, b) => { st.tab = b.dataset.tab; Router.tampilkan({ pertahankan: true }); });
      ctx.on('change', '[data-saklar]', (e, c) => { const o = {}; o[c.dataset.saklar] = c.checked ? 'ya' : 'tidak'; T('pengaturan.simpan', { nilai: o }, { sesudah: [['pengaturan.get', {}]] }).then(() => UI.toast('Disimpan', 'ok'), UI.galat); });
      ctx.on('change', '[data-mx]', (e, c) => { const [k, kanal] = c.dataset.mx.split(':'); matriks[k][kanal] = c.checked; });
      ctx.on('click', '#bSimpanM', (e, b) => { b.classList.add('sibuk'); simpanM().then(() => b.classList.remove('sibuk'), (er) => { b.classList.remove('sibuk'); UI.galat(er); }); });
      ctx.on('click', '[data-tpl]', (e, b) => Notif.template(b.dataset.tpl, matriks[b.dataset.tpl], matriks, simpanM));
      ctx.on('click', '#bUji', (e, b) => { const t = $('#ujiTujuan', ctx.el).value.trim(); if (!t) return UI.toast('Isi nomor WA atau email tujuan', 'galat'); b.classList.add('sibuk');
        T('notif.uji', { kanal: /@/.test(t) ? 'EMAIL' : 'WA', tujuan: t }).then((r) => { b.classList.remove('sibuk'); UI.toast(r.ok ? 'Pesan uji terkirim' : 'Gagal: ' + r.respon, r.ok ? 'ok' : 'galat'); }, (er) => { b.classList.remove('sibuk'); UI.galat(er); }); });
      ctx.on('click', '#bKuras', (e, b) => { b.classList.add('sibuk'); T('notif.kuras', {}).then((r) => { b.classList.remove('sibuk'); UI.toast(r.lewati ? 'Antrean sedang diproses' : r.diproses + ' pesan diproses', 'ok'); Data.c = {}; Router.tampilkan({ diam: true }); }, (er) => { b.classList.remove('sibuk'); UI.galat(er); }); });
      ctx.on('click', '[data-ulang]', (e, b) => T('antrian.ulang', { ids: [b.dataset.ulang] }, { sesudah: [['antrian.list', {}]] }).then(() => { UI.toast('Dimasukkan ulang ke antrean', 'ok'); Router.segarkanDiam(); }, UI.galat));
      ctx.on('click', '#bBlast', () => Notif.formBlast());
      ctx.on('click', '[data-henti]', (e, b) => UI.konfirmasi('Hentikan blast?', 'Pesan yang belum terkirim dibatalkan.', 'Hentikan', true).then((y) => y && T('blast.hentikan', { id: b.dataset.henti }, { sesudah: [['blast.list', {}]] }).then((r) => { UI.toast(r.dibatalkan + ' pesan dibatalkan', 'ok'); Router.segarkanDiam(); }, UI.galat)));
      if (st.tab === 'antrean') Tabel.ikat(ctx, { st: HST.get('ant'), data: antre || [], kunci: 'id_antrian' }, () => Router.tampilkan({ diam: true }));
    });
  } });

/* ====================== PENGATURAN (Superadmin) ====================== */
Router.daftar('pengaturan', { judul: 'Pengaturan', peran: ['superadmin'], kerangka: 'tabel', muat: () => [['pengaturan.get', {}]],
  render(ctx) {
    const st = ctx.st; st.tab = st.tab || 'umum';
    return Q('pengaturan.get', {}, { ttl: 5000 }).then((pg) => {
      if (ctx.basi()) return;
      const n = pg.nilai, v = (k) => n[k] ? n[k].nilai : '';
      let isi = '';
      if (st.tab === 'umum') isi = '<form class="kartu tumpuk-l" id="fUmum">' + Form.render([{ k: 'NAMA_PORTAL', label: 'Nama portal', lebar: true }, { k: 'TAGLINE', label: 'Tagline beranda', lebar: true }, { k: 'NAMA_INSTANSI', label: 'Nama ruang kerja (header)' },
        { k: 'APP_URL', label: 'Alamat frontend (GitHub Pages)', jenis: 'url', ph: 'https://username.github.io/portal-arsip', bantu: 'Dipakai di tautan pesan & QR kwitansi.' }, { k: 'WA_ADMIN', label: 'WhatsApp admin', jenis: 'tel', ph: '0812…' }, { k: 'EMAIL_ADMIN', label: 'Email admin (notifikasi)', jenis: 'email' },
        { k: 'REKENING_INFO', label: 'Petunjuk pembayaran (tampil di halaman lacak)', jenis: 'textarea', lebar: true, baris: 4 }], { NAMA_PORTAL: v('NAMA_PORTAL'), TAGLINE: v('TAGLINE'), NAMA_INSTANSI: v('NAMA_INSTANSI'), APP_URL: v('APP_URL') || location.origin + location.pathname.replace(/index\.html$/, '').replace(/\/$/, ''), WA_ADMIN: v('WA_ADMIN'), EMAIL_ADMIN: v('EMAIL_ADMIN'), REKENING_INFO: v('REKENING_INFO') }) +
        '<button class="btn primer" type="submit" style="justify-self:start">Simpan pengaturan</button></form>';
      if (st.tab === 'rahasia') isi = '<div class="tumpuk-l">' + Object.keys(pg.rahasia).map((k) => { const r = pg.rahasia[k]; return '<form class="kartu tumpuk" data-rahasia="' + k + '"><div class="baris antara"><div><h3>' + esc(r.label) + '</h3><small class="muted mono">' + k + '</small></div>' + (r.ada ? '<span class="badge ok">Tersimpan</span>' : '<span class="badge waspada">Belum diisi</span>') + '</div>' +
        (r.ada ? '<p class="mono kecil" style="word-break:break-all">' + esc(r.tersamar) + '</p>' : '') + '<div class="baris"><input class="inp" name="nilai" style="flex:1;min-width:200px" placeholder="' + (r.ada ? 'Tempel nilai baru untuk mengganti' : 'Tempel nilai') + '" autocomplete="off" spellcheck="false">' +
        '<button class="btn primer" type="submit">Simpan</button>' + (r.ada ? '<button class="btn bahaya" type="button" data-hapus-r="' + k + '">Hapus</button>' : '') + '</div>' +
        (k === 'GOOGLE_CLIENT_ID' ? '<p class="muted kecil">Tambahkan <code>' + esc(location.origin) + '</code> di Authorized JavaScript origins pada Google Cloud Console.</p>' : '<p class="muted kecil">Disimpan di Script Properties (bukan Sheets). Hanya tampil tersamar.</p>') + '</form>'; }).join('') + '</div>';
      if (st.tab === 'sistem') isi = '<div class="grid g2"><div class="kartu tumpuk"><h3>Server</h3><table class="tabel"><tbody>' + [['Versi backend', pg.sistem.versi], ['Versi frontend', VERSI], ['Respons terakhir', API.lastMs + ' ms'], ['Pemicu aktif', pg.pemicu.join(', ') || '— (jalankan setupAppEnvironment)'], ['Sisa kuota email', pg.kuotaEmail]]
        .map((x) => '<tr><td class="muted">' + x[0] + '</td><td class="tebal">' + esc(x[1]) + '</td></tr>').join('') + '</tbody></table><a class="btn" href="' + esc(pg.sistem.spreadsheet) + '" target="_blank" rel="noopener">' + ik('database', 's') + 'Buka database Sheets</a></div>' +
        '<div class="kartu tumpuk"><h3>Performa & cache</h3><label class="baris antara"><span>Jaga cache tetap hangat (pemicu 1 menit)<br><small class="muted">Memakai kuota pemicu ±90 menit/hari (akun gratis).</small></span><span class="saklar"><input type="checkbox" id="kwarm"' + (pg.sistem.keepWarm !== 'off' ? ' checked' : '') + '><span></span></span></label>' +
        '<div><button class="btn" id="bSegar">' + ik('refresh', 's') + 'Segarkan cache server</button><p class="muted kecil" style="margin-top:6px">Pakai setelah mengedit data langsung di Google Sheets (tanpa ini perubahan terlihat ≤ 1 jam).</p></div></div></div>';
      if (st.tab === 'migrasi') isi = '<div class="kartu tumpuk-l"><div><h3>Migrasi dari spreadsheet versi lama</h3><p class="muted">Spreadsheet lama hanya dibaca. Data dicocokkan berdasarkan nama kolom, aman diulang (tidak membuat data ganda), dan keputusan di app baru (status, peran, sandi) tidak ditimpa.</p></div>' +
        '<div class="baris"><input class="inp" id="mSumber" style="flex:1;min-width:240px" placeholder="URL atau ID spreadsheet lama" value="' + esc(st.sumber || '') + '"><button class="btn primer" id="bPindai">' + ik('search', 's') + 'Pindai (dry-run)</button></div><div id="mHasil">' + (st.hasil || '') + '</div></div>';
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>Pengaturan</h1><p>Konfigurasi portal, integrasi, sistem, dan migrasi data.</p></div></div>' + tabHtml([['umum', 'Umum', 'settings'], ['rahasia', 'Integrasi & rahasia', 'key'], ['sistem', 'Sistem', 'server'], ['migrasi', 'Migrasi data', 'database']], st.tab) + isi;
      ctx.on('click', '[data-tab]', (e, b) => { st.tab = b.dataset.tab; Router.tampilkan({ pertahankan: true }); });
      ctx.on('submit', '#fUmum', (e) => { e.preventDefault(); const b = $('button[type=submit]', e.target); b.classList.add('sibuk'); T('pengaturan.simpan', { nilai: Form.baca(e.target) }, { sesudah: [['pengaturan.get', {}]] })
        .then(() => { b.classList.remove('sibuk'); UI.toast('Pengaturan disimpan', 'ok'); Data.c = {}; Sesi.muatBoot().then(() => Shell.gambarUlang()).then(() => Router.tampilkan({ diam: true })); }, (er) => { b.classList.remove('sibuk'); Form.galat(e.target, er); }); });
      ctx.on('submit', '[data-rahasia]', (e, f) => { e.preventDefault(); const nilai = $('[name=nilai]', f).value.trim(); if (!nilai) return UI.toast('Kolom kosong — tidak ada yang diubah.');
        T('rahasia.simpan', { kunci: f.dataset.rahasia, nilai }, { sesudah: [['pengaturan.get', {}]] }).then(() => { UI.toast('Tersimpan di Script Properties', 'ok'); Router.segarkanDiam(); }, UI.galat); });
      ctx.on('click', '[data-hapus-r]', (e, b) => UI.konfirmasi('Hapus ' + b.dataset.hapusR + '?', 'Fitur yang memakainya akan berhenti.', 'Hapus', true).then((y) => y && T('rahasia.simpan', { kunci: b.dataset.hapusR, nilai: '__HAPUS__' }, { sesudah: [['pengaturan.get', {}]] }).then(() => Router.segarkanDiam(), UI.galat)));
      ctx.on('change', '#kwarm', (e) => T('sistem.keepWarm', { aktif: e.target.checked }).then(() => UI.toast('Disimpan', 'ok'), UI.galat));
      ctx.on('click', '#bSegar', (e, b) => { b.classList.add('sibuk'); T('sistem.segarkan', {}).then((r) => { b.classList.remove('sibuk'); Data.hapusSemua(); UI.toast(r.pesan, 'ok'); }, (er) => { b.classList.remove('sibuk'); UI.galat(er); }); });
      const gambarMigrasi = (r) => '<p class="tebal" style="margin-bottom:8px">Sumber: ' + esc(r.judul) + '</p><div class="tabel-wrap"><table class="tabel"><thead><tr><th>Tabel</th><th class="angka">Baris sumber</th><th class="angka">Baru</th><th class="angka">Diperbarui</th><th class="angka">Dilewati</th><th></th></tr></thead><tbody>' +
        r.hasil.map((h) => '<tr><td><b>' + esc(h.tabel) + '</b></td>' + (h.ada ? '<td class="angka">' + h.sumber + '</td><td class="angka">' + h.tambah + '</td><td class="angka">' + h.ubah + '</td><td class="angka">' + h.lewat + '</td><td>' + (h.tambah || h.ubah ? '<button class="btn primer kecil" data-impor="' + esc(h.tabel) + '">Impor</button>' : '<span class="badge ok">Sinkron</span>') + '</td>'
          : '<td colspan="5" class="muted">Tidak ada di sumber</td>') + '</tr>').join('') + '</tbody></table></div><p class="muted kecil" style="margin-top:8px">Impor per tabel agar tidak melewati batas 6 menit. Ulangi pindai sebelum peluncuran untuk menangkap data terbaru (delta-sync).</p>';
      ctx.on('click', '#bPindai', (e, b) => { const s = $('#mSumber', ctx.el).value.trim(); st.sumber = s; b.classList.add('sibuk');
        T('migrasi.pindai', { sumber: s }, { batasMs: 120000 }).then((r) => { b.classList.remove('sibuk'); st.hasil = gambarMigrasi(r); $('#mHasil', ctx.el).innerHTML = st.hasil; }, (er) => { b.classList.remove('sibuk'); UI.galat(er); }); });
      ctx.on('click', '[data-impor]', (e, b) => { b.classList.add('sibuk'); T('migrasi.impor', { sumber: st.sumber, tabel: b.dataset.impor }, { batasMs: 360000 }).then((h) => { b.classList.remove('sibuk'); b.outerHTML = '<span class="badge ok">+' + h.tambah + ' / ~' + h.ubah + '</span>'; st.hasil = $('#mHasil', ctx.el).innerHTML; UI.toast(h.tabel + ': ' + h.tambah + ' baru, ' + h.ubah + ' diperbarui', 'ok'); }, (er) => { b.classList.remove('sibuk'); UI.galat(er); }); });
    });
  } });
