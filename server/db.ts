import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'klinik_rahayu.db');
export const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function getClinicTodayDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getClinicNowTimestamp(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`;
}

export function getClinicDayOfWeek(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const day = utc.getUTCDay();
  return day === 0 ? 7 : day; // 1 (Senin) .. 7 (Minggu)
}

const DAY_CODE_MAP: Record<number, string> = {
  1: 'SEN',
  2: 'SEL',
  3: 'RAB',
  4: 'KAM',
  5: 'JUM',
  6: 'SAB',
  7: 'MIN',
};

export function formatDailyVisitCode(tanggalKunjungan: string, urutanHarian: number): string {
  const datePart = tanggalKunjungan.replace(/-/g, '');
  const dayCode = DAY_CODE_MAP[getClinicDayOfWeek(tanggalKunjungan)] ?? 'KJN';
  return `${datePart}-${dayCode}-${String(urutanHarian).padStart(3, '0')}`;
}

export function generateDailyNoRm(tanggalKunjungan: string, urutanHarian: number): string {
  const datePart = tanggalKunjungan.replace(/-/g, '');
  const existingRows = db
    .prepare('SELECT no_rm FROM pasien WHERE no_rm LIKE ?')
    .all(`RM-${datePart}-%`) as Array<{ no_rm: string }>;

  let maxExistingSeq = 0;
  for (const row of existingRows) {
    const lastSeg = row.no_rm.split('-').pop() ?? '';
    const parsed = Number.parseInt(lastSeg, 10);
    if (Number.isFinite(parsed) && parsed > maxExistingSeq) {
      maxExistingSeq = parsed;
    }
  }

  const seq = Math.max(urutanHarian, maxExistingSeq + 1);
  return `RM-${formatDailyVisitCode(tanggalKunjungan, seq)}`;
}

export function shiftClinicDate(baseDateStr: string, deltaDays: number): string {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  utc.setUTCDate(utc.getUTCDate() + deltaDays);
  return utc.toISOString().slice(0, 10);
}

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      pin_hash TEXT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'petugas')),
      aktif INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS poliklinik (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kode TEXT NOT NULL UNIQUE,
      nama TEXT NOT NULL,
      aktif INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS dokter (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      poliklinik_id INTEGER NOT NULL,
      nama TEXT NOT NULL,
      no_telepon TEXT NOT NULL,
      aktif INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (poliklinik_id) REFERENCES poliklinik(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS jadwal_praktik (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dokter_id INTEGER NOT NULL,
      hari INTEGER NOT NULL CHECK(hari BETWEEN 1 AND 7),
      jam_mulai TEXT NOT NULL,
      jam_selesai TEXT NOT NULL,
      FOREIGN KEY (dokter_id) REFERENCES dokter(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS pasien (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      no_rm TEXT NOT NULL UNIQUE,
      nik TEXT NOT NULL UNIQUE,
      no_bpjs TEXT NULL,
      nama TEXT NOT NULL,
      tempat_lahir TEXT NOT NULL,
      tanggal_lahir TEXT NOT NULL,
      jenis_kelamin TEXT NOT NULL CHECK(jenis_kelamin IN ('L', 'P')),
      alamat TEXT NOT NULL,
      no_telepon TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS pendaftaran (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pasien_id INTEGER NOT NULL,
      poliklinik_id INTEGER NOT NULL,
      dokter_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      tanggal_kunjungan TEXT NOT NULL,
      jenis_pasien TEXT NOT NULL CHECK(jenis_pasien IN ('baru', 'lama')),
      jenis_penjamin TEXT NOT NULL DEFAULT 'umum' CHECK(jenis_penjamin IN ('umum', 'bpjs')),
      no_rujukan TEXT NULL,
      nomor_urut INTEGER NOT NULL,
      nomor_antrean TEXT NOT NULL,
      urutan_harian INTEGER NULL,
      no_kunjungan TEXT NULL,
      status TEXT NOT NULL DEFAULT 'menunggu' CHECK(status IN ('menunggu', 'dipanggil', 'selesai')),
      waktu_dipanggil TEXT NULL,
      waktu_selesai TEXT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (pasien_id) REFERENCES pasien(id) ON DELETE RESTRICT,
      FOREIGN KEY (poliklinik_id) REFERENCES poliklinik(id) ON DELETE RESTRICT,
      FOREIGN KEY (dokter_id) REFERENCES dokter(id) ON DELETE RESTRICT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
      UNIQUE(poliklinik_id, tanggal_kunjungan, nomor_urut)
    );
  `);

  // Non-destructive migrations for existing SQLite databases
  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  if (!userCols.some((c) => c.name === 'pin_hash')) {
    db.exec('ALTER TABLE users ADD COLUMN pin_hash TEXT NULL;');
  }

  const pasienCols = db.prepare('PRAGMA table_info(pasien)').all() as Array<{ name: string }>;
  if (!pasienCols.some((c) => c.name === 'no_bpjs')) {
    db.exec('ALTER TABLE pasien ADD COLUMN no_bpjs TEXT NULL;');
  }
  db.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_pasien_no_bpjs_unique ON pasien(no_bpjs) WHERE no_bpjs IS NOT NULL AND no_bpjs != '';"
  );

  const pendaftaranCols = db.prepare('PRAGMA table_info(pendaftaran)').all() as Array<{ name: string }>;
  if (!pendaftaranCols.some((c) => c.name === 'jenis_penjamin')) {
    db.exec("ALTER TABLE pendaftaran ADD COLUMN jenis_penjamin TEXT NOT NULL DEFAULT 'umum';");
  }
  if (!pendaftaranCols.some((c) => c.name === 'no_rujukan')) {
    db.exec('ALTER TABLE pendaftaran ADD COLUMN no_rujukan TEXT NULL;');
  }
  if (!pendaftaranCols.some((c) => c.name === 'urutan_harian')) {
    db.exec('ALTER TABLE pendaftaran ADD COLUMN urutan_harian INTEGER NULL;');
  }
  if (!pendaftaranCols.some((c) => c.name === 'no_kunjungan')) {
    db.exec('ALTER TABLE pendaftaran ADD COLUMN no_kunjungan TEXT NULL;');
  }

  // Backfill sequential daily visit numbers per tanggal_kunjungan for existing records
  const missingDaily = db
    .prepare("SELECT COUNT(*) as cnt FROM pendaftaran WHERE urutan_harian IS NULL OR no_kunjungan IS NULL OR no_kunjungan = ''")
    .get() as { cnt: number };

  if (missingDaily.cnt > 0) {
    const allRows = db
      .prepare('SELECT id, tanggal_kunjungan FROM pendaftaran ORDER BY tanggal_kunjungan ASC, id ASC')
      .all() as Array<{ id: number; tanggal_kunjungan: string }>;

    const dateCounters = new Map<string, number>();
    const updateStmt = db.prepare('UPDATE pendaftaran SET urutan_harian = ?, no_kunjungan = ? WHERE id = ?');
    db.transaction(() => {
      for (const row of allRows) {
        const nextSeq = (dateCounters.get(row.tanggal_kunjungan) ?? 0) + 1;
        dateCounters.set(row.tanggal_kunjungan, nextSeq);
        updateStmt.run(nextSeq, formatDailyVisitCode(row.tanggal_kunjungan, nextSeq), row.id);
      }
    })();
  }

  db.exec(
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_pendaftaran_tanggal_urutan_harian ON pendaftaran(tanggal_kunjungan, urutan_harian) WHERE urutan_harian IS NOT NULL;'
  );
  db.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_pendaftaran_no_kunjungan ON pendaftaran(no_kunjungan) WHERE no_kunjungan IS NOT NULL AND no_kunjungan != '';"
  );
}

export function seedMasterAndPatients(): void {
  const poliCount = (db.prepare('SELECT COUNT(*) as cnt FROM poliklinik').get() as { cnt: number }).cnt;
  if (poliCount === 0) {
    const insertPoli = db.prepare('INSERT INTO poliklinik (kode, nama, aktif) VALUES (?, ?, 1)');
    const pA = insertPoli.run('A', 'Poli Umum').lastInsertRowid as number;
    const pB = insertPoli.run('B', 'Poli Gigi').lastInsertRowid as number;
    const pC = insertPoli.run('C', 'Poli KIA & KB').lastInsertRowid as number;

    const insertDokter = db.prepare(
      'INSERT INTO dokter (poliklinik_id, nama, no_telepon, aktif) VALUES (?, ?, ?, 1)'
    );
    const d1 = insertDokter.run(pA, 'dr. Ni Made Sari Dewi', '081236100101').lastInsertRowid as number;
    const d2 = insertDokter.run(pA, 'dr. I Wayan Aditya Putra', '081236100102').lastInsertRowid as number;
    const d3 = insertDokter.run(pB, 'drg. Putu Ayu Lestari', '081236100201').lastInsertRowid as number;
    const d4 = insertDokter.run(pB, 'drg. Made Bagus Pratama', '081236100202').lastInsertRowid as number;
    const d5 = insertDokter.run(pC, 'dr. Luh Gede Ratna Puspita', '081236100301').lastInsertRowid as number;

    const insertJadwal = db.prepare(
      'INSERT INTO jadwal_praktik (dokter_id, hari, jam_mulai, jam_selesai) VALUES (?, ?, ?, ?)'
    );

    // dr. Ni Made Sari Dewi: Senin - Minggu (selalu tersedia)
    for (let h = 1; h <= 7; h++) {
      insertJadwal.run(d1, h, '08:00', '14:00');
    }
    // dr. I Wayan Aditya Putra: Senin - Jumat sore
    for (let h = 1; h <= 5; h++) {
      insertJadwal.run(d2, h, '14:00', '20:00');
    }
    // drg. Putu Ayu Lestari: Senin - Minggu pagi
    for (let h = 1; h <= 7; h++) {
      insertJadwal.run(d3, h, '08:30', '13:30');
    }
    // drg. Made Bagus Pratama: Selasa, Kamis, Sabtu
    for (const h of [2, 4, 6]) {
      insertJadwal.run(d4, h, '15:00', '20:00');
    }
    // dr. Luh Gede Ratna Puspita: Senin - Minggu
    for (let h = 1; h <= 7; h++) {
      insertJadwal.run(d5, h, '09:00', '15:00');
    }
  }

  const pasienCount = (db.prepare('SELECT COUNT(*) as cnt FROM pasien').get() as { cnt: number }).cnt;
  if (pasienCount === 0) {
    const insertPasien = db.prepare(`
      INSERT INTO pasien (no_rm, nik, no_bpjs, nama, tempat_lahir, tanggal_lahir, jenis_kelamin, alamat, no_telepon)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertPasien.run('RM000001', '5171011205920001', '0001234567891', 'I Ketut Darmawan', 'Denpasar', '1992-05-12', 'L', 'Jl. Tukad Yeh Aya No. 42, Denpasar Selatan', '081338401001');
    insertPasien.run('RM000002', '5171024808950002', '0001234567892', 'Ni Luh Putu Ariani', 'Badung', '1995-08-08', 'P', 'Jl. Raya Sesetan No. 118, Denpasar', '081338401002');
    insertPasien.run('RM000003', '5171031503880003', null, 'Made Adi Wirawan', 'Gianyar', '1988-03-15', 'L', 'Jl. Teuku Umar Barat No. 75, Denpasar', '081338401003');
    insertPasien.run('RM000004', '5171046111980004', '0001234567894', 'Komang Ayu Trisna', 'Tabanan', '1998-11-21', 'P', 'Jl. Gatot Subroto Timur No. 19, Denpasar', '081338401004');
    insertPasien.run('RM000005', '5171012401790005', null, 'Gede Suardana', 'Singaraja', '1979-01-24', 'L', 'Jl. Hang Tuah No. 9, Sanur, Denpasar', '081338401005');
  }
}

export function seedSampleVisitsIfEmpty(userId: number): void {
  const count = (db.prepare('SELECT COUNT(*) as cnt FROM pendaftaran').get() as { cnt: number }).cnt;
  if (count > 0) return;

  const poliA = db.prepare("SELECT id FROM poliklinik WHERE kode = 'A'").get() as { id: number } | undefined;
  const poliB = db.prepare("SELECT id FROM poliklinik WHERE kode = 'B'").get() as { id: number } | undefined;
  const poliC = db.prepare("SELECT id FROM poliklinik WHERE kode = 'C'").get() as { id: number } | undefined;
  if (!poliA || !poliB || !poliC) return;

  const dokA = db.prepare('SELECT id FROM dokter WHERE poliklinik_id = ? LIMIT 1').get(poliA.id) as { id: number };
  const dokB = db.prepare('SELECT id FROM dokter WHERE poliklinik_id = ? LIMIT 1').get(poliB.id) as { id: number };
  const dokC = db.prepare('SELECT id FROM dokter WHERE poliklinik_id = ? LIMIT 1').get(poliC.id) as { id: number };

  const patients = db.prepare('SELECT id FROM pasien ORDER BY id ASC').all() as Array<{ id: number }>;
  if (patients.length < 5) return;

  const today = getClinicTodayDate();
  const yesterday = shiftClinicDate(today, -1);
  const threeDaysAgo = shiftClinicDate(today, -3);

  const insertReg = db.prepare(`
    INSERT INTO pendaftaran
      (pasien_id, poliklinik_id, dokter_id, user_id, tanggal_kunjungan, jenis_pasien, jenis_penjamin, no_rujukan, nomor_urut, nomor_antrean, urutan_harian, no_kunjungan, status, waktu_dipanggil, waktu_selesai)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const runSeed = db.transaction(() => {
    // Historical records for reports
    insertReg.run(patients[0].id, poliA.id, dokA.id, userId, threeDaysAgo, 'baru', 'bpjs', '022001011126Y000101', 1, 'A-001', 1, formatDailyVisitCode(threeDaysAgo, 1), 'selesai', `${threeDaysAgo} 08:15:00`, `${threeDaysAgo} 08:30:00`);
    insertReg.run(patients[1].id, poliC.id, dokC.id, userId, threeDaysAgo, 'baru', 'bpjs', '022001021126Y000102', 1, 'C-001', 2, formatDailyVisitCode(threeDaysAgo, 2), 'selesai', `${threeDaysAgo} 09:10:00`, `${threeDaysAgo} 09:28:00`);
    insertReg.run(patients[2].id, poliB.id, dokB.id, userId, yesterday, 'baru', 'umum', null, 1, 'B-001', 1, formatDailyVisitCode(yesterday, 1), 'selesai', `${yesterday} 09:05:00`, `${yesterday} 09:35:00`);
    insertReg.run(patients[0].id, poliA.id, dokA.id, userId, yesterday, 'lama', 'bpjs', '022001011126Y000109', 1, 'A-001', 2, formatDailyVisitCode(yesterday, 2), 'selesai', `${yesterday} 10:00:00`, `${yesterday} 10:18:00`);

    // Today's active queue
    insertReg.run(patients[3].id, poliA.id, dokA.id, userId, today, 'baru', 'bpjs', '022001041126Y000201', 1, 'A-001', 1, formatDailyVisitCode(today, 1), 'selesai', `${today} 08:10:00`, `${today} 08:25:00`);
    insertReg.run(patients[0].id, poliA.id, dokA.id, userId, today, 'lama', 'bpjs', '022001011126Y000202', 2, 'A-002', 2, formatDailyVisitCode(today, 2), 'dipanggil', `${today} 08:30:00`, null);
    insertReg.run(patients[4].id, poliA.id, dokA.id, userId, today, 'baru', 'umum', null, 3, 'A-003', 3, formatDailyVisitCode(today, 3), 'menunggu', null, null);

    insertReg.run(patients[2].id, poliB.id, dokB.id, userId, today, 'lama', 'umum', null, 1, 'B-001', 4, formatDailyVisitCode(today, 4), 'dipanggil', `${today} 08:40:00`, null);
    insertReg.run(patients[1].id, poliB.id, dokB.id, userId, today, 'lama', 'bpjs', '022001021126Y000205', 2, 'B-002', 5, formatDailyVisitCode(today, 5), 'menunggu', null, null);

    insertReg.run(patients[1].id, poliC.id, dokC.id, userId, today, 'lama', 'umum', null, 1, 'C-001', 6, formatDailyVisitCode(today, 6), 'menunggu', null, null);
  });

  runSeed();
}
