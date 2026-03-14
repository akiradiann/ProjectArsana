
import prisma from '../config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Handling __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);



// Map Indonesian months to index
const monthsID: { [key: string]: number } = {
  'Januari': 0, 'Februari': 1, 'Maret': 2, 'April': 3, 'Mei': 4, 'Juni': 5,
  'Juli': 6, 'Agustus': 7, 'September': 8, 'Oktober': 9, 'November': 10, 'Desember': 11
};

function parseIndonesianDate(dateStr: string): Date | null {
  // Format: "29 Desember 2025" or "18 Desember 2025"
  const parts = dateStr.trim().split(' ');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const monthStr = parts[1];
  const year = parseInt(parts[2], 10);
  
  const month = monthsID[monthStr];
  if (month === undefined) return null;
  
  return new Date(year, month, day);
}

function parseShortDate(dateStr: string): Date | null {
  // Format: "30/12/25" -> DD/MM/YY
  const parts = dateStr.trim().split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  let year = parseInt(parts[2], 10);
  if (year < 100) year += 2000; // Assume 20xx
  
  return new Date(year, month, day);
}

function parseCSVLine(line: string): string[] {
  const result = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result.map(s => s.trim().replace(/^"|"$/g, '').trim()); // Clean quotes
}

async function main() {
  // Determine path to CSV. Assuming script is in backend/src/scripts/
  // and CSV is in project root (../../../../data-seed-suratmasuk.csv relative to this file?)
  // Structure: 
  // root/
  //   data-seed-suratmasuk.csv
  //   backend/
  //     src/
  //       scripts/
  //         seedSuratMasuk.ts
  
  const csvPath = path.resolve(__dirname, '../../../data-seed-suratmasuk.csv');
  console.log(`Reading CSV from: ${csvPath}`);
  
  if (!fs.existsSync(csvPath)) {
    console.error('CSV file not found!');
    return;
  }

  const fileContent = fs.readFileSync(csvPath, 'utf-8');
  // Normalize newlines to \n then split
  const lines = fileContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim() !== '');
  
  // Skip header
  const dataLines = lines.slice(1);
  
  console.log(`Found ${dataLines.length} records to seed.`);

  for (let i = 0; i < dataLines.length; i++) {
    const line = dataLines[i];
    const columns = parseCSVLine(line);
    
    // Columns mapping:
    // 0: Tanggal Penerimaan Surat (30/12/25)
    // 1: Nomor Surat (B/...)
    // 2: Tanggal Surat Asli (29 Desember 2025)
    // 3: Sifat (Biasa)
    // 4: Perihal
    // 5: Pengirim
    // 6: Penerima
    // 7: Unit Pengolah
    // 8: Petugas Penanggung Jawab
    // 9: Kode Klasifikasi
    
    // Check if we have enough columns. Note that the last column might be empty string which is fine.
    if (columns.length < 9) {
      console.warn(`Skipping line ${i + 2}: insufficient columns (${columns.length})`);
      continue;
    }

    const tglTerimaStr = columns[0];
    const noSurat = columns[1];
    const tglAsliStr = columns[2];
    const sifat = columns[3];
    const perihal = columns[4];
    const pengirim = columns[5];
    const penerima = columns[6];
    const unitPengolah = columns[7];
    const petugas = columns[8];
    const kodeKlasifikasi = columns[9] || '';

    const tglTerima = parseShortDate(tglTerimaStr);
    const tglAsli = parseIndonesianDate(tglAsliStr);

    if (!tglTerima || !tglAsli) {
      console.warn(`Skipping line ${i + 2}: invalid date format. Received: '${tglTerimaStr}', Date: '${tglAsliStr}'`);
      continue;
    }

    try {
      await prisma.letter.create({
        data: {
            type: 'masuk',
            no: `${i + 1}`, // Simple sequence
            dateReceived: tglTerima,
            letterDate: tglAsli,
            letterNumber: noSurat,
            nature: sifat,
            summary: perihal,
            from: pengirim,
            to: penerima,
            handler: unitPengolah,
            note: petugas,
            classificationCode: kodeKlasifikasi
        }
      });
      console.log(`Inserted record ${i + 1}: ${noSurat}`);
    } catch (e) {
      console.error(`Error inserting record ${i + 1}:`, e);
    }
  }
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
