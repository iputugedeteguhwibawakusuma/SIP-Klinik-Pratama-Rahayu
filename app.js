const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const today = new Date();
const dateISO = today.toISOString().slice(0, 10);
const formatDate = (value = dateISO) => new Date(`${value}T12:00:00`).toLocaleDateString('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});
const dateStamp = (value = dateISO) => {
  const d = new Date(`${value}T12:00:00`);
  const days = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
  return `${value.replaceAll('-','')}-${days[d.getDay()]}`
};
const esc = (str = '') => String(str).replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
} [c]));
const seedPatients = [{
    id: 'p1',
    rm: 'RM000001',
    nik: '5171014506920001',
    bpjs: '0001122334455',
    name: 'Ni Wayan Sari',
    birth: '1992-05-14',
    place: 'Denpasar',
    gender: 'Perempuan',
    phone: '081338001122',
    address: 'Jl. Raya Sesetan, Denpasar',
    payer: 'BPJS Kesehatan'
  },
  {
    id: 'p2',
    rm: 'RM000002',
    nik: '5171021208890002',
    bpjs: '0001122334456',
    name: 'I Ketut Arya',
    birth: '1989-08-12',
    place: 'Badung',
    gender: 'Laki-laki',
    phone: '081234567890',
    address: 'Jl. Tukad Yeh Aya, Denpasar',
    payer: 'BPJS Kesehatan'
  },
  {
    id: 'p3',
    rm: 'RM000003',
    nik: '5171030205910003',
    bpjs: '',
    name: 'Ni Luh Sari',
    birth: '1995-05-14',
    place: 'Denpasar',
    gender: 'Perempuan',
    phone: '081287654321',
    address: 'Jl. Diponegoro, Denpasar',
    payer: 'Umum'
  },
  {
    id: 'p4',
    rm: 'RM000004',
    nik: '5171041501880004',
    bpjs: '0009988776655',
    name: 'I Gede Putra',
    birth: '1988-01-15',
    place: 'Gianyar',
    gender: 'Laki-laki',
    phone: '081236789012',
    address: 'Jl. Gatot Subroto, Denpasar',
    payer: 'BPJS Kesehatan'
  },
  {
    id: 'p5',
    rm: 'RM000005',
    nik: '5171052803960005',
    bpjs: '',
    name: 'Putu Ayu Lestari',
    birth: '1996-03-28',
    place: 'Tabanan',
    gender: 'Perempuan',
    phone: '081298765432',
    address: 'Jl. Teuku Umar, Denpasar',
    payer: 'Umum'
  },
  {
    id: 'p6',
    rm: 'RM000006',
    nik: '5171060407820006',
    bpjs: '0007766554433',
    name: 'Made Surya',
    birth: '1982-07-04',
    place: 'Denpasar',
    gender: 'Laki-laki',
    phone: '081233445566',
    address: 'Jl. Hayam Wuruk, Denpasar',
    payer: 'BPJS Kesehatan'
  },
  {
    id: 'p7',
    rm: 'RM000007',
    nik: '5171072201940007',
    bpjs: '',
    name: 'Komang Dewi',
    birth: '1994-01-22',
    place: 'Klungkung',
    gender: 'Perempuan',
    phone: '081255667788',
    address: 'Jl. Ahmad Yani, Denpasar',
    payer: 'Umum'
  }
];
const seedAppointments = [{
    id: 'a1',
    patientId: 'p1',
    date: dateISO,
    type: 'Lama',
    payer: 'BPJS Kesehatan',
    clinic: 'Poli Umum',
    doctor: 'dr. Made Wijaya',
    queue: 'A-001',
    status: 'Selesai',
    time: '08:12'
  },
  {
    id: 'a2',
    patientId: 'p2',
    date: dateISO,
    type: 'Lama',
    payer: 'BPJS Kesehatan',
    clinic: 'Poli Gigi',
    doctor: 'drg. Putu Lestari',
    queue: 'B-001',
    status: 'Selesai',
    time: '08:24'
  },
  {
    id: 'a3',
    patientId: 'p4',
    date: dateISO,
    type: 'Lama',
    payer: 'BPJS Kesehatan',
    clinic: 'Poli Umum',
    doctor: 'dr. Made Wijaya',
    queue: 'A-002',
    status: 'Dipanggil',
    time: '08:41'
  },
  {
    id: 'a4',
    patientId: 'p3',
    date: dateISO,
    type: 'Baru',
    payer: 'Umum',
    clinic: 'Poli KIA',
    doctor: 'dr. Komang Dewi',
    queue: 'C-001',
    status: 'Menunggu',
    time: '08:52'
  },
  {
    id: 'a5',
    patientId: 'p5',
    date: dateISO,
    type: 'Baru',
    payer: 'Umum',
    clinic: 'Poli Umum',
    doctor: 'dr. Made Wijaya',
    queue: 'A-003',
    status: 'Menunggu',
    time: '09:03'
  },
  {
    id: 'a6',
    patientId: 'p6',
    date: dateISO,
    type: 'Lama',
    payer: 'BPJS Kesehatan',
    clinic: 'Poli Gigi',
    doctor: 'drg. Putu Lestari',
    queue: 'B-002',
    status: 'Menunggu',
    time: '09:15'
  },
  {
    id: 'a7',
    patientId: 'p7',
    date: dateISO,
    type: 'Baru',
    payer: 'Umum',
    clinic: 'Poli Umum',
    doctor: 'dr. Made Wijaya',
    queue: 'A-004',
    status: 'Menunggu',
    time: '09:28'
  }
];

function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : fallback
  } catch {
    return fallback
  }
}
let patients = load('rahayu-patients', seedPatients);
let appointments = load('rahayu-appointments', seedAppointments);
let view = 'dashboard';
let selectedPatient = '';
const save = () => {
  localStorage.setItem('rahayu-patients', JSON.stringify(patients));
  localStorage.setItem('rahayu-appointments', JSON.stringify(appointments))
};
const patientFor = a => patients.find(p => p.id === a.patientId) || {
  name: 'Pasien',
  rm: '—',
  phone: '—'
};
const statusClass = s => s === 'Selesai' ? 'status-done' : s === 'Dipanggil' ? 'status-called' : s === 'Dibatalkan' ? 'status-cancel' : 'status-wait';
const statusBadge = s => `<span class="status ${statusClass(s)}">${esc(s)}</span>`;
const avatarLetters = n => n.split(' ').slice(0, 2).map(x => x[0]).join('').toUpperCase();
const todays = () => appointments.filter(a => a.date === dateISO);
const pending = () => todays().filter(a => a.status === 'Menunggu');
const called = () => todays().find(a => a.status === 'Dipanggil');
const pageHeader = (eyebrow, title, sub, actions = '') => `<div class="page-header"><div><div class="eyebrow">${eyebrow}</div><h1 class="page-title">${title}</h1><p class="page-subtitle">${sub}</p></div>${actions?`<div class="header-actions">${actions}</div>`:''}</div>`;
const btn = (text, action, style = '') => `<button class="button ${style}" data-action="${action}">${text}</button>`;

function appointmentRows(list, showActions = true) {
  return list.map(a => {
    const p = patientFor(a);
    return `<tr><td class="mono"><b>${esc(a.queue)}</b></td><td><div class="patient-cell"><span class="patient-mini">${avatarLetters(p.name||'P')}</span><span><strong>${esc(p.name)}</strong><small>${esc(p.rm)}</small></span></div></td><td>${esc(a.clinic)}</td><td>${esc(a.doctor)}</td><td>${esc(a.payer==='BPJS Kesehatan'?'BPJS':'Umum')}</td><td>${esc(a.time||'—')}</td><td>${statusBadge(a.status)}</td>${showActions?`<td><button class="text-link" data-detail="${a.id}">Detail</button></td>`:''}</tr>`
  }).join('')
}

function dashboard() {
  const list = todays();
  const finished = list.filter(a => a.status === 'Selesai').length;
  const waits = list.filter(a => a.status === 'Menunggu').length;
  const polies = ['Poli Umum', 'Poli Gigi', 'Poli KIA'];
  const clinicCounts = polies.map(n => list.filter(a => a.clinic === n).length);
  const monthly = [4, 6, 5, 8, 7, 9, 8, 11, 8, 12, 10, 13];
  return `${pageHeader('RINGKASAN HARI INI','Selamat pagi, Admin Rahayu 👋',`${formatDate()} · Berikut ringkasan aktivitas klinik hari ini.`,`${btn('↻ Segarkan','refresh')}${btn('＋ Daftar pasien','registration','button-primary')}`)}
<div class="grid stats-grid"><article class="stat-card"><div class="stat-top"><span>Kunjungan hari ini</span><span class="stat-icon">♙</span></div><div class="stat-number">${list.length}</div><div class="stat-foot"><span class="trend">${list.filter(a=>a.type==='Baru').length} baru</span> · ${list.filter(a=>a.type==='Lama').length} pasien lama</div></article><article class="stat-card"><div class="stat-top"><span>Antrean menunggu</span><span class="stat-icon orange">◷</span></div><div class="stat-number">${waits}</div><div class="stat-foot">${called()?'1 pasien sedang dipanggil':'Belum ada pasien dipanggil'}</div></article><article class="stat-card"><div class="stat-top"><span>Pelayanan selesai</span><span class="stat-icon blue">✓</span></div><div class="stat-number">${finished}</div><div class="stat-foot">Dari ${list.length} kunjungan hari ini</div></article><article class="stat-card"><div class="stat-top"><span>Total pasien terdaftar</span><span class="stat-icon purple">♧</span></div><div class="stat-number">${patients.length}</div><div class="stat-foot">Data pasien terdaftar</div></article></div>
<div class="grid dashboard-grid"><section class="panel"><div class="panel-head"><div><h2 class="panel-title">Statistik kunjungan</h2><p class="panel-caption">Jumlah pasien yang berkunjung bulan ini</p></div><select class="filter-select" aria-label="Periode"><option>12 bulan terakhir</option><option>6 bulan terakhir</option></select></div><div class="chart-area"><div class="chart-summary"><strong>${list.length}</strong><span>kunjungan hari ini</span></div><div class="chart" aria-label="Grafik kunjungan bulanan">${monthly.map((n,i)=>`<div class="chart-col"><span class="bar" style="height:${n*7}px"></span><span class="bar primary" style="height:${Math.max(18,n*8+(clinicCounts[i%3]*4))}px"></span></div>`).join('')}</div><div class="chart-labels"><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>Mei</span><span>Jun</span><span>Jul</span><span>Agu</span><span>Sep</span><span>Okt</span><span>Nov</span><span>Des</span></div><div class="chart-legend"><span><i class="legend-dot"></i>Tahun ini</span><span><i class="legend-dot muted-dot"></i>Tahun lalu</span></div></div></section><section class="panel"><div class="panel-head"><div><h2 class="panel-title">Jadwal praktik hari ini</h2><p class="panel-caption">Dokter yang bertugas hari ini</p></div><button class="text-link" data-view="doctors">Lihat jadwal →</button></div><div class="schedule-list"><div class="schedule-item"><span class="schedule-time">08:00</span><span class="schedule-info"><strong>dr. Made Wijaya</strong><small>Poli Umum · s/d 14:00</small></span><span class="schedule-tag">Aktif</span></div><div class="schedule-item"><span class="schedule-time">08:00</span><span class="schedule-info"><strong>drg. Putu Lestari</strong><small>Poli Gigi · s/d 13:00</small></span><span class="schedule-tag busy">Sibuk</span></div><div class="schedule-item"><span class="schedule-time">09:00</span><span class="schedule-info"><strong>dr. Komang Dewi</strong><small>Poli KIA · s/d 15:00</small></span><span class="schedule-tag">Aktif</span></div></div></section></div>
<div class="grid bottom-grid"><section class="panel"><div class="panel-head"><div><h2 class="panel-title">Kunjungan terbaru</h2><p class="panel-caption">Pendaftaran pasien hari ini</p></div><button class="text-link" data-view="history">Lihat semua →</button></div><div class="table-wrap"><table><thead><tr><th>No. antrean</th><th>Pasien</th><th>Poliklinik</th><th>Dokter</th><th>Penjamin</th><th>Jam</th><th>Status</th></tr></thead><tbody>${appointmentRows(list.slice(-5).reverse(),false)||'<tr><td colspan="7" class="empty-state">Belum ada kunjungan hari ini.</td></tr>'}</tbody></table></div></section><section class="panel"><div class="panel-head"><div><h2 class="panel-title">Antrean saat ini</h2><p class="panel-caption">Ringkasan antrean poliklinik</p></div><button class="text-link" data-view="queue">Kelola →</button></div>${called()?`<div class="queue-highlight"><div><small>Sedang dipanggil</small><strong>${esc(called().queue)}</strong></div><div class="queue-room">${esc(patientFor(called()).name)}<b>${esc(called().clinic)}</b></div></div>`:`<div class="queue-highlight"><div><small>Antrean berikutnya</small><strong>${pending()[0]?esc(pending()[0].queue):'—'}</strong></div><div class="queue-room">Belum dipanggil<b>Siap dilayani</b></div></div>`}<div class="queue-list">${pending().slice(0,3).map(a=>`<div class="queue-row"><span class="queue-row-left"><b class="queue-number">${esc(a.queue)}</b><span class="queue-patient">${esc(patientFor(a).name)}<small>${esc(a.clinic)}</small></span></span>${statusBadge(a.status)}</div>`).join('')||'<div class="empty-state" style="padding:18px">Antrean kosong</div>'}</div></section></div>`
}

function registration() {
  const p = patients.find(x => x.id === selectedPatient);
  return `${pageHeader('LAYANAN PASIEN','Pendaftaran pasien','Catat kunjungan baru dan dapatkan nomor antrean secara otomatis.',`${btn('← Kembali ke dashboard','dashboard')}`)}<div class="form-layout"><form class="panel form-panel" id="registrationForm"><div class="form-section"><h2 class="form-section-title"><span class="section-number">01</span> Data pasien</h2><div class="form-grid"><div class="field full"><label for="existingPatient">Pasien terdaftar? <span class="required">*</span></label><select id="existingPatient"><option value="new">Pasien baru — buat data pasien</option>${patients.map(x=>`<option value="${x.id}" ${p?.id===x.id?'selected':''}>${esc(x.name)} · ${esc(x.rm)} · NIK ${esc(x.nik)}</option>`).join('')}</select></div><div class="field"><label for="patientName">Nama lengkap <span class="required">*</span></label><input id="patientName" required placeholder="Nama sesuai identitas" value="${p?esc(p.name):''}" /></div><div class="field"><label for="nik">NIK <span class="required">*</span></label><input id="nik" required inputmode="numeric" maxlength="16" placeholder="16 digit NIK" value="${p?esc(p.nik):''}" /></div><div class="field"><label for="birthPlace">Tempat lahir</label><input id="birthPlace" placeholder="Kota kelahiran" value="${p?esc(p.place):''}" /></div><div class="field"><label for="birthDate">Tanggal lahir <span class="required">*</span></label><input id="birthDate" type="date" required value="${p?esc(p.birth):''}" /></div><div class="field"><label for="gender">Jenis kelamin <span class="required">*</span></label><select id="gender"><option ${!p||p.gender==='Perempuan'?'selected':''}>Perempuan</option><option ${p?.gender==='Laki-laki'?'selected':''}>Laki-laki</option></select></div><div class="field"><label for="phone">Nomor telepon</label><input id="phone" inputmode="tel" placeholder="08xxxxxxxxxx" value="${p?esc(p.phone):''}" /></div><div class="field full"><label for="address">Alamat lengkap</label><textarea id="address" placeholder="Jalan, desa/kelurahan, kecamatan">${p?esc(p.address):''}</textarea></div></div></div><div class="form-section"><h2 class="form-section-title"><span class="section-number">02</span> Detail kunjungan</h2><div class="form-grid"><div class="field"><label for="payer">Jenis penjamin <span class="required">*</span></label><select id="payer"><option>Umum</option><option>BPJS Kesehatan</option></select></div><div class="field"><label for="bpjs">Nomor kartu BPJS</label><input id="bpjs" inputmode="numeric" maxlength="13" placeholder="13 digit nomor kartu" value="${p?esc(p.bpjs):''}" /></div><div class="field"><label for="clinic">Poliklinik tujuan <span class="required">*</span></label><select id="clinic"><option>Poli Umum</option><option>Poli Gigi</option><option>Poli KIA</option></select></div><div class="field"><label for="doctor">Dokter praktik <span class="required">*</span></label><select id="doctor"><option>dr. Made Wijaya</option><option>drg. Putu Lestari</option><option>dr. Komang Dewi</option></select></div><div class="field"><label for="visitDate">Tanggal kunjungan <span class="required">*</span></label><input id="visitDate" type="date" required value="${dateISO}" min="${dateISO}" /></div><div class="field"><label for="referral">Nomor rujukan faskes</label><input id="referral" placeholder="Jika menggunakan BPJS" /></div></div></div><div class="form-actions"><button type="reset" class="button" data-action="resetRegistration">Kosongkan</button><button type="submit" class="button button-primary">Simpan & dapatkan antrean <span>→</span></button></div></form><aside class="form-aside"><section class="panel aside-card"><h3 class="aside-title">Nomor antrean berikutnya</h3><div class="queue-preview"><small>Pratinjau antrean · Poli Umum</small><strong>${nextQueue('Poli Umum')}</strong><span>Nomor terbit setelah pendaftaran disimpan</span></div><div class="info-line"><span>Tanggal layanan</span><strong>${formatDate()}</strong></div><div class="info-line"><span>Jam operasional</span><strong>08.00 – 15.00</strong></div></section><section class="panel aside-card"><h3 class="aside-title">Informasi pendaftaran</h3><div class="notice">Pastikan <b>NIK pasien benar</b> sebelum menyimpan. Nomor antrean dibuat otomatis mengikuti poliklinik tujuan.</div><div class="info-line"><span>Pasien baru</span><strong>Data tersimpan otomatis</strong></div><div class="info-line"><span>Pasien lama</span><strong>Pilih dari daftar pasien</strong></div></section></aside></div>`
}

function nextQueue(clinic, date = dateISO) {
  const letter = {
    'Poli Umum': 'A',
    'Poli Gigi': 'B',
    'Poli KIA': 'C'
  } [clinic] || 'A';
  const n = appointments.filter(a => a.date === date && a.clinic === clinic).length + 1;
  return `${letter}-${String(n).padStart(3,'0')}`
}

function patientsPage() {
  const q = ($('#patientSearch')?.value || '').trim().toLowerCase();
  const rows = patients.filter(p => [p.name, p.rm, p.nik, p.bpjs, p.phone].join(' ').toLowerCase().includes(q));
  return `${pageHeader('DATA MASTER','Data pasien','Kelola informasi pasien yang terdaftar di Klinik Pratama Rahayu.',`${btn('＋ Pasien baru','registration','button-primary')}`)}<div class="section-toolbar"><div class="toolbar-left"><input class="search" id="patientSearch" placeholder="⌕  Cari nama, NIK, atau nomor rekam medis..." value="${esc(q)}" /><select class="filter-select" id="genderFilter"><option value="">Semua pasien</option><option>Perempuan</option><option>Laki-laki</option></select></div><span class="page-subtitle">${rows.length} pasien terdaftar</span></div><section class="panel data-panel"><div class="table-wrap"><table><thead><tr><th>No. rekam medis</th><th>Nama pasien</th><th>NIK</th><th>Jenis kelamin</th><th>No. telepon</th><th>Penjamin</th><th>Aksi</th></tr></thead><tbody>${rows.map(p=>`<tr><td class="mono"><b>${esc(p.rm)}</b></td><td><div class="patient-cell"><span class="patient-mini">${avatarLetters(p.name)}</span><span><strong>${esc(p.name)}</strong><small>${esc(p.place||'—')}, ${p.birth?formatDate(p.birth):'—'}</small></span></div></td><td class="mono">${esc(p.nik)}</td><td>${esc(p.gender)}</td><td>${esc(p.phone||'—')}</td><td>${esc(p.payer==='BPJS Kesehatan'?'BPJS':'Umum')}</td><td><button class="text-link" data-patient="${p.id}">Lihat detail</button></td></tr>`).join('')||'<tr><td colspan="7"><div class="empty-state"><span class="empty-icon">⌕</span><strong>Pasien tidak ditemukan</strong>Periksa kembali kata kunci pencarian Anda.</div></td></tr>'}</tbody></table></div><div class="table-footer"><span>Menampilkan ${rows.length} dari ${patients.length} pasien</span><span>Data tersimpan di perangkat ini</span></div></section>`
}

function queuePage() {
  const clinics = ['Poli Umum', 'Poli Gigi', 'Poli KIA'];
  const c = called();
  return `${pageHeader('LAYANAN PASIEN','Antrean poliklinik','Pantau dan kelola antrean pasien pada setiap poliklinik.',`${btn('▣ Layar antrean','publicQueue')}${btn('↻ Segarkan','refresh')}`)}<div class="grid stats-grid"><article class="stat-card"><div class="stat-top"><span>Total antrean</span><span class="stat-icon">☷</span></div><div class="stat-number">${todays().length}</div><div class="stat-foot">Terdaftar hari ini</div></article><article class="stat-card"><div class="stat-top"><span>Menunggu</span><span class="stat-icon orange">◷</span></div><div class="stat-number">${pending().length}</div><div class="stat-foot">Siap untuk dipanggil</div></article><article class="stat-card"><div class="stat-top"><span>Sedang dipanggil</span><span class="stat-icon blue">↗</span></div><div class="stat-number">${c?1:0}</div><div class="stat-foot">${c?esc(c.queue)+' · '+esc(c.clinic):'Belum ada panggilan aktif'}</div></article><article class="stat-card"><div class="stat-top"><span>Selesai</span><span class="stat-icon">✓</span></div><div class="stat-number">${todays().filter(a=>a.status==='Selesai').length}</div><div class="stat-foot">Pelayanan hari ini</div></article></div><div class="grid doctor-grid">${clinics.map(clinic=>{const list=todays().filter(a=>a.clinic===clinic);const active=list.find(a=>a.status==='Dipanggil');const wait=list.filter(a=>a.status==='Menunggu');const doctor=clinic==='Poli Umum'?'dr. Made Wijaya':clinic==='Poli Gigi'?'drg. Putu Lestari':'dr. Komang Dewi';return `<section class="panel"><div class="panel-head"><div><h2 class="panel-title">${clinic}</h2><p class="panel-caption">${doctor}</p></div><span class="schedule-tag">${list.length} pasien</span></div><div class="queue-highlight"><div><small>Sedang dipanggil</small><strong>${active?esc(active.queue):'—'}</strong></div><div class="queue-room">${active?esc(patientFor(active).name):'Belum ada panggilan'}<b>${active?statusBadge(active.status):'Siap melayani'}</b></div></div><div class="queue-list">${wait.map(a=>`<div class="queue-row"><span class="queue-row-left"><b class="queue-number">${esc(a.queue)}</b><span class="queue-patient">${esc(patientFor(a).name)}<small>Terdaftar ${esc(a.time||'hari ini')}</small></span></span>${statusBadge(a.status)}</div>`).join('')||'<div class="empty-state" style="padding:15px">Tidak ada antrean menunggu</div>'}</div><div style="padding:0 14px 14px;display:flex;gap:7px">${active?btn('✓ Tandai selesai',`complete:${active.id}`,'button-soft'):btn('▶ Panggil berikutnya',`call:${clinic}`,'button-primary')}<button class="button" data-view="history">Riwayat</button></div></section>`}).join('')}</div>`
}

function historyPage() {
  let q = ($('#historySearch')?.value || '').toLowerCase();
  let filter = $('#historyFilter')?.value || 'Semua status';
  const list = appointments.filter(a => {
    const p = patientFor(a);
    return `${p.name} ${p.rm} ${a.queue} ${a.clinic}`.toLowerCase().includes(q) && (filter === 'Semua status' || a.status === filter)
  }).sort((a, b) => b.time?.localeCompare(a.time || '') || b.date.localeCompare(a.date));
  return `${pageHeader('RIWAYAT LAYANAN','Riwayat kunjungan','Telusuri semua kunjungan dan status pelayanan pasien.',`${btn('↓ Unduh laporan','export','button-primary')}`)}<div class="section-toolbar"><div class="toolbar-left"><input class="search" id="historySearch" placeholder="⌕  Cari nama pasien atau nomor antrean..." value="${esc(q)}" /><select class="filter-select" id="historyFilter"><option>Semua status</option><option ${filter==='Menunggu'?'selected':''}>Menunggu</option><option ${filter==='Dipanggil'?'selected':''}>Dipanggil</option><option ${filter==='Selesai'?'selected':''}>Selesai</option><option ${filter==='Dibatalkan'?'selected':''}>Dibatalkan</option></select><input class="filter-select" id="dateFilter" type="date" value="" aria-label="Filter tanggal" /></div><span class="page-subtitle">${list.length} kunjungan</span></div><section class="panel data-panel"><div class="table-wrap"><table><thead><tr><th>No. antrean</th><th>Pasien</th><th>Poliklinik</th><th>Dokter</th><th>Penjamin</th><th>Jam</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${appointmentRows(list)||'<tr><td colspan="8"><div class="empty-state"><strong>Belum ada kunjungan</strong>Data kunjungan yang cocok akan tampil di sini.</div></td></tr>'}</tbody></table></div><div class="table-footer"><span>Menampilkan ${list.length} kunjungan</span><span>Kunjungan terbaru di urutan pertama</span></div></section>`
}

function reportsPage() {
  let list = appointments;
  let completed = list.filter(a => a.status === 'Selesai').length;
  let bpjs = list.filter(a => a.payer === 'BPJS Kesehatan').length;
  return `${pageHeader('ANALISIS KLINIK','Laporan kunjungan','Ringkasan aktivitas pelayanan dan kunjungan pasien.',`${btn('↓ Ekspor CSV','export','button-primary')}`)}<div class="section-toolbar"><div class="toolbar-left"><input type="date" id="reportStart" class="filter-select" value="${dateISO}"/><span class="page-subtitle">sampai</span><input type="date" id="reportEnd" class="filter-select" value="${dateISO}"/><button class="button" data-action="applyReport">Terapkan</button></div></div><div class="grid report-cards"><article class="panel report-card"><span>Total kunjungan</span><strong>${list.length}</strong><small>Semua kunjungan</small></article><article class="panel report-card"><span>Pasien baru</span><strong>${list.filter(a=>a.type==='Baru').length}</strong><small>Pasien pertama kali</small></article><article class="panel report-card"><span>BPJS Kesehatan</span><strong>${bpjs}</strong><small>${list.length?Math.round(bpjs/list.length*100):0}% dari kunjungan</small></article></div><div class="grid bottom-grid"><section class="panel"><div class="panel-head"><div><h2 class="panel-title">Ringkasan pelayanan</h2><p class="panel-caption">Status dari semua kunjungan yang tercatat</p></div></div><div class="table-wrap"><table><thead><tr><th>Status</th><th>Jumlah pasien</th><th>Persentase</th></tr></thead><tbody>${['Selesai','Dipanggil','Menunggu','Dibatalkan'].map(s=>{const n=list.filter(a=>a.status===s).length;return `<tr><td>${statusBadge(s)}</td><td><b>${n}</b></td><td>${list.length?Math.round(n/list.length*100):0}%</td></tr>`}).join('')}</tbody></table></div></section><section class="panel"><div class="panel-head"><div><h2 class="panel-title">Kunjungan per poliklinik</h2><p class="panel-caption">Distribusi layanan hari ini</p></div></div><div class="schedule-list">${['Poli Umum','Poli Gigi','Poli KIA'].map(n=>{let count=list.filter(a=>a.clinic===n).length;return `<div class="schedule-item"><span class="schedule-info"><strong>${n}</strong><small>${count} pasien terdaftar</small></span><span class="schedule-tag">${list.length?Math.round(count/list.length*100):0}%</span></div>`}).join('')}</div></section></div>`
}

function doctorsPage() {
  const doctors = [
    { name: 'dr. Made Wijaya', clinic: 'Poli Umum', time: 'Senin – Sabtu · 08.00 – 14.00', phone: '0812 3610 0101', initial: 'MW' },
    { name: 'drg. Putu Lestari', clinic: 'Poli Gigi', time: 'Senin – Sabtu · 08.00 – 13.00', phone: '0812 3610 0202', initial: 'PL' },
    { name: 'dr. Komang Dewi', clinic: 'Poli KIA', time: 'Senin – Sabtu · 09.00 – 15.00', phone: '0812 3610 0303', initial: 'KD' }
  ];
  return `${pageHeader('DATA MASTER', 'Dokter & poliklinik', 'Informasi tenaga medis dan jam praktik klinik.', `${btn('＋ Tambah dokter', 'addDoctor', 'button-primary')}`)}
    <div class="grid doctor-grid">${doctors.map(d => `<article class="panel doctor-card"><div class="doctor-head"><span class="doctor-avatar">${d.initial}</span><span><strong>${d.name}</strong><small>${d.clinic}</small></span></div><div class="doctor-detail"><span>Jadwal praktik <b>${d.time}</b></span><span>Telepon <b>${d.phone}</b></span></div></article>`).join('')}</div>
    <section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2 class="panel-title">Jam layanan klinik</h2><p class="panel-caption">Informasi untuk pasien dan petugas</p></div></div><div class="schedule-list"><div class="schedule-item"><span class="schedule-info"><strong>Senin–Sabtu</strong><small>Layanan poliklinik dan pendaftaran</small></span><span class="schedule-tag">08.00 – 15.00</span></div><div class="schedule-item"><span class="schedule-info"><strong>Minggu & hari libur</strong><small>Klinik tutup</small></span><span class="schedule-tag busy">Tutup</span></div></div></section>`;
}

function settingsPage() {
  return `${pageHeader('PREFERENSI', 'Pengaturan aplikasi', 'Kelola preferensi dasar sistem pendaftaran klinik.', '')}
    <div class="grid settings-grid"><section class="panel settings-card"><h2 class="panel-title">Preferensi layanan</h2><div class="setting-row"><span>Konfirmasi sebelum menghapus<small>Mencegah penghapusan data yang tidak disengaja</small></span><button class="switch on" aria-label="Aktifkan konfirmasi"></button></div><div class="setting-row"><span>Notifikasi suara antrean<small>Bunyikan notifikasi saat antrean dipanggil</small></span><button class="switch on" aria-label="Aktifkan suara"></button></div><div class="setting-row"><span>Pendaftaran pasien BPJS<small>Tampilkan pengingat nomor kartu BPJS</small></span><button class="switch on" aria-label="Aktifkan BPJS"></button></div></section><section class="panel settings-card"><h2 class="panel-title">Tentang sistem</h2><div class="info-line"><span>Nama klinik</span><strong>Klinik Pratama Rahayu</strong></div><div class="info-line"><span>Jam layanan</span><strong>Senin – Sabtu, 08.00 – 15.00</strong></div><div class="info-line"><span>Versi aplikasi</span><strong>SIP Rahayu · 1.0</strong></div><div class="notice" style="margin-top:13px">Data aplikasi disimpan pada perangkat ini. Lakukan ekspor laporan secara berkala untuk menyimpan salinan data.</div><button class="button" style="margin-top:12px" data-action="export">↓ Ekspor data kunjungan</button></section></div>`;
}
const titles={dashboard:'Dashboard',registration:'Pendaftaran',patients:'Data Pasien',queue:'Antrean Poliklinik',history:'Riwayat Kunjungan',reports:'Laporan',doctors:'Dokter & Poliklinik',settings:'Pengaturan'};
function render(keepSearch=false){const oldSearch=keepSearch?$('#patientSearch')?.value||$('#historySearch')?.value:'';$('#content').innerHTML=({dashboard,registration,patients:patientsPage,queue:queuePage,history:historyPage,reports:reportsPage,doctors:doctorsPage,settings:settingsPage}[view]||dashboard)();$('#crumbTitle').textContent=titles[view]||'Dashboard';$$('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.view===view));$('#queueCount').textContent=pending().length;$('#sidebar').classList.remove('open');if(oldSearch){const input=$('#patientSearch')||$('#historySearch');if(input){input.value=oldSearch;input.dispatchEvent(new Event('input'))}}}
function go(v){view=v;selectedPatient='';render();window.scrollTo({top:0,behavior:'smooth'})}
let toastTimer;function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2800)}
function openPatientModal(id) {
  const p = patients.find(x => x.id === id);
  if (!p) return;
  const visits = appointments.filter(a => a.patientId === id).sort((a, b) => b.date.localeCompare(a.date));
  $('#modalTitle').textContent = p.name;
  const details = [
    ['No. rekam medis', p.rm], ['NIK', p.nik],
    ['Tempat, tanggal lahir', `${p.place || '—'}, ${p.birth ? formatDate(p.birth) : '—'}`],
    ['Jenis kelamin', p.gender], ['Nomor telepon', p.phone || '—'],
    ['Penjamin', p.payer || 'Umum'], ['Nomor BPJS', p.bpjs || '—'], ['Alamat', p.address || '—']
  ];
  $('#modalBody').innerHTML = `<div class="detail-grid">${details.map(([label, value]) => `<div class="detail-item"><small>${label}</small><strong>${esc(value)}</strong></div>`).join('')}</div>
    <h3 class="panel-title" style="margin:21px 0 10px">Riwayat kunjungan · ${visits.length}</h3>
    <div class="appointment-list">${visits.map(a => `<div class="appointment-card"><span><strong>${esc(a.queue)} · ${esc(a.clinic)}</strong><small>${formatDate(a.date)} · ${esc(a.doctor)}</small></span>${statusBadge(a.status)}</div>`).join('') || '<div class="notice">Belum ada riwayat kunjungan.</div>'}</div>
    <div class="modal-actions"><button class="button" id="modalDone">Tutup</button><button class="button button-primary" data-register-patient="${p.id}">Daftarkan kunjungan</button></div>`;
  $('#modalBackdrop').hidden = false;
  $('#modalBackdrop').dataset.patient = id;
}

function openAppointmentModal(id) {
  const a = appointments.find(x => x.id === id);
  if (!a) return;
  const p = patientFor(a);
  $('#modalTitle').textContent = 'Detail kunjungan';
  const details = [
    ['Nama pasien', p.name], ['No. rekam medis', p.rm], ['Tanggal', formatDate(a.date)],
    ['Jam daftar', a.time || '—'], ['Penjamin', a.payer], ['Jenis kunjungan', a.type], ['Status', a.status]
  ];
  const action = a.status === 'Menunggu'
    ? `<button class="button button-primary" data-action="callOne:${a.id}">▶ Panggil pasien</button>`
    : a.status === 'Dipanggil' ? `<button class="button button-primary" data-action="complete:${a.id}">✓ Tandai selesai</button>` : '';
  $('#modalBody').innerHTML = `<div class="queue-display"><span class="eyebrow">NOMOR ANTREAN</span><strong>${esc(a.queue)}</strong><p>${esc(a.clinic)} · ${esc(a.doctor)}</p></div>
    <div class="detail-grid" style="margin-top:18px">${details.map(([label, value]) => `<div class="detail-item"><small>${label}</small><strong>${esc(value)}</strong></div>`).join('')}</div>
    <div class="modal-actions"><button class="button" id="modalDone">Tutup</button>${action}</div>`;
  $('#modalBackdrop').hidden = false;
}

  function saveRegistration(form) {
    const get = id => $('#' + id).value.trim();
    let patient = patients.find(p => p.id === get('existingPatient'));
    if (get('existingPatient') === 'new') {
      if (!/^\d{16}$/.test(get('nik'))) {
        toast('NIK harus terdiri dari 16 digit.');
        $('#nik').focus();
        return
      }
      if (patients.some(p => p.nik === get('nik'))) {
        toast('NIK sudah terdaftar. Pilih pasien dari daftar.');
        return
      }
      patient = {
        id: 'p' + Date.now(),
        rm: 'RM' + String(patients.length + 1).padStart(6, '0'),
        nik: get('nik'),
        bpjs: get('bpjs'),
        name: get('patientName'),
        birth: get('birthDate'),
        place: get('birthPlace'),
        gender: get('gender'),
        phone: get('phone'),
        address: get('address'),
        payer: get('payer')
      };
      patients.push(patient)
    } else if (patient) {
      patient.bpjs = get('bpjs') || patient.bpjs;
      patient.phone = get('phone') || patient.phone
    }
    const clinic = get('clinic');
    const date = get('visitDate');
    const letters = {
      'Poli Umum': 'A',
      'Poli Gigi': 'B',
      'Poli KIA': 'C'
    };
    const a = {
      id: 'a' + Date.now(),
      patientId: patient.id,
      date,
      type: patient.id.startsWith('p') && Number(patient.id.slice(1)) > seedPatients.length ? 'Baru' : 'Lama',
      payer: get('payer') === 'BPJS Kesehatan' ? 'BPJS Kesehatan' : 'Umum',
      clinic,
      doctor: get('doctor'),
      queue: nextQueue(clinic, date),
      status: 'Menunggu',
      time: new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    appointments.push(a);
    save();
    render();
    toast(`Pendaftaran berhasil · nomor antrean ${a.queue}`);
    openAppointmentModal(a.id)
  }

  function updateStatus(id, status) {
    const a = appointments.find(x => x.id === id);
    if (!a) return;
    a.status = status;
    save();
    render();
    toast(status === 'Selesai' ? `Antrean ${a.queue} selesai dilayani.` : `Status antrean diperbarui: ${status}.`)
  }

  function callNext(clinic) {
    const a = pending().find(x => !clinic || x.clinic === clinic);
    if (!a) {
      toast('Tidak ada antrean menunggu.');
      return
    }
    const current = todays().find(x => x.clinic === a.clinic && x.status === 'Dipanggil');
    if (current) {
      toast(`Selesaikan antrean ${current.queue} terlebih dahulu.`);
      return
    }
    a.status = 'Dipanggil';
    save();
    render();
    toast(`Memanggil antrean ${a.queue} · ${patientFor(a).name}`)
  }

  function exportCsv() {
    const rows = [
      ['Tanggal', 'Jam', 'Antrean', 'No RM', 'Nama Pasien', 'Poliklinik', 'Dokter', 'Penjamin', 'Jenis', 'Status'], ...appointments.map(a => {
        const p = patientFor(a);
        return [a.date, a.time, a.queue, p.rm, p.name, a.clinic, a.doctor, a.payer, a.type, a.status]
      })
    ];
    const csv = rows.map(r => r.map(v => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(',')).join('\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], {
      type: 'text/csv;charset=utf-8'
    }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-kunjungan-${dateISO}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast('Laporan berhasil diunduh.')
  }

  function publicQueue() {
    const modal = $('#modalBackdrop');
    $('#modalTitle').textContent = 'Layar antrean klinik';
    $('#modalBody').innerHTML = `<div class="grid" style="gap:10px">${['Poli Umum','Poli Gigi','Poli KIA'].map(clinic=>{const a=todays().filter(x=>x.clinic===clinic);const active=a.find(x=>x.status==='Dipanggil');return `<div class="appointment-card"><span><strong>${clinic}</strong><small>Sedang dipanggil · ${a.filter(x=>x.status==='Menunggu').length} menunggu</small></span><b class="mono" style="font-size:18px;color:#168047">${active?esc(active.queue):'—'}</b></div>`}).join('')}</div><p class="page-subtitle" style="text-align:center;margin-top:15px">Klinik Pratama Rahayu · ${formatDate()}</p>`;
    modal.hidden = false
  }
  $('#todayText').textContent = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(today);
  $('#year').textContent = today.getFullYear();
  render();
  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-view]');
    if (nav) {
      go(nav.dataset.view);
      return
    }
    const det = e.target.closest('[data-detail]');
    if (det) {
      openAppointmentModal(det.dataset.detail);
      return
    }
    const pat = e.target.closest('[data-patient]');
    if (pat) {
      openPatientModal(pat.dataset.patient);
      return
    }
    const reg = e.target.closest('[data-register-patient]');
    if (reg) {
      selectedPatient = reg.dataset.registerPatient;
      $('#modalBackdrop').hidden = true;
      go('registration');
      return
    }
    const action = e.target.closest('[data-action]');
    if (action) {
      const value = action.dataset.action;
      if (value === 'refresh') {
        save();
        render();
        toast('Data berhasil disegarkan.')
      } else if (value === 'export') exportCsv();
      else if (value === 'publicQueue') publicQueue();
      else if (value.startsWith('complete:')) updateStatus(value.split(':')[1], 'Selesai');
      else if (value.startsWith('call:')) callNext(value.slice(5));
      else if (value.startsWith('callOne:')) {
        const id = value.split(':')[1];
        $('#modalBackdrop').hidden = true;
        updateStatus(id, 'Dipanggil')
      } else if (value === 'applyReport') toast('Periode laporan diperbarui.');
      else if (value === 'addDoctor') toast('Hubungi administrator untuk menambahkan data dokter.');
      else if (value === 'resetRegistration') {
        setTimeout(() => render(), 0)
      }
      return
    }
    if (e.target.id === 'modalDone' || e.target.closest('#modalDone')) $('#modalBackdrop').hidden = true;
    if (e.target.id === 'modalClose' || e.target.closest('#modalClose') || e.target === $('#modalBackdrop')) $('#modalBackdrop').hidden = true;
    if (e.target.closest('.switch')) e.target.closest('.switch').classList.toggle('on');
    if (e.target.id === 'mobileMenu') $('#sidebar').classList.toggle('open');
    if (e.target.id === 'notificationButton') toast('Tidak ada notifikasi baru.');
    if (e.target.id === 'profileButton') toast('Anda masuk sebagai Administrator.');
  });
  document.addEventListener('submit', e => {
    if (e.target.id === 'registrationForm') {
      e.preventDefault();
      saveRegistration(e.target)
    }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'patientSearch') {
      const pos = e.target.selectionStart;
      render(true);
      const n = $('#patientSearch');
      n?.focus();
      n?.setSelectionRange(pos, pos)
    }
    if (e.target.id === 'historySearch') {
      const pos = e.target.selectionStart;
      render(true);
      const n = $('#historySearch');
      n?.focus();
      n?.setSelectionRange(pos, pos)
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'existingPatient') {
      selectedPatient = e.target.value === 'new' ? '' : e.target.value;
      render()
    }
    if (e.target.id === 'historyFilter') {
      render(true)
    }
    if (e.target.id === 'genderFilter') {
      const rows = $$('#content tbody tr');
      rows.forEach(row => row.style.display = !e.target.value || row.children[3]?.textContent === e.target.value ? '' : 'none')
    }
  });
