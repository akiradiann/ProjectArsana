
import prisma from '../config/database.js';

// Helper to get random date between start and end
function getRandomDate(start: Date, end: Date) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

// Helper to pad number
function pad(num: number, size: number) {
  let s = num + "";
  while (s.length < size) s = "0" + s;
  return s;
}

const START_DATE = new Date('2026-01-02');
const END_DATE = new Date('2026-02-15');
const HANDLER = 'Raja Para Budak';

async function seedIncomingLetters(count: number) {
  console.log(`Seeding ${count} Regular Incoming Letters...`);
  for (let i = 0; i < count; i++) {
    const letterDate = getRandomDate(START_DATE, END_DATE);
    const dateReceived = new Date(letterDate);
    dateReceived.setDate(dateReceived.getDate() + Math.floor(Math.random() * 3)); // Received 0-3 days later

    await prisma.letter.create({
      data: {
        type: 'masuk',
        no: `SM/2026/${pad(Math.floor(Math.random() * 1000), 4)}`,
        letterNumber: `IN/${pad(i + 1, 3)}/2026`,
        letterDate: letterDate,
        dateReceived: dateReceived,
        nature: ['Biasa', 'Penting', 'Segera'][Math.floor(Math.random() * 3)],
        summary: `Surat Masuk Rutin ${i + 1} perihal koordinasi kegiatan bulan Januari-Februari`,
        from: `Instansi Pengirim ${String.fromCharCode(65 + (i % 5))}`,
        to: 'Kepala Dinas',
        handler: HANDLER,
        note: 'Srikandi',
      }
    });
  }
}

async function seedIncomingInvitations(count: number) {
  console.log(`Seeding ${count} Incoming Invitations...`);
  for (let i = 0; i < count; i++) {
    const letterDate = getRandomDate(START_DATE, END_DATE);
    const dateReceived = new Date(letterDate);
    dateReceived.setDate(dateReceived.getDate() + Math.floor(Math.random() * 2));

    const eventDate = new Date(letterDate);
    eventDate.setDate(eventDate.getDate() + 7); // Event is 7 days after letter date

    await prisma.letter.create({
      data: {
        type: 'masuk',
        no: `SM/INV/2026/${pad(Math.floor(Math.random() * 1000), 4)}`,
        letterNumber: `INV/${pad(i + 1, 3)}/2026`,
        letterDate: letterDate,
        dateReceived: dateReceived,
        nature: 'Segera',
        summary: `Undangan Rapat Koordinasi ${i + 1}`,
        from: `Sekretariat Daerah ${String.fromCharCode(65 + (i % 3))}`,
        to: 'Kepala Dinas',
        handler: HANDLER,
        note: 'Manual',
        invitation: {
          create: {
            eventDate: eventDate,
            eventTime: '09:00 WIB',
            location: 'Ruang Rapat Utama',
            notes: 'Harap hadir tepat waktu'
          }
        }
      }
    });
  }
}

async function seedOutgoingLetters(count: number) {
  console.log(`Seeding ${count} Outgoing Letters...`);
  for (let i = 0; i < count; i++) {
    const letterDate = getRandomDate(START_DATE, END_DATE);
    const dateCreated = letterDate;

    await prisma.letter.create({
      data: {
        type: 'keluar',
        no: `SK/2026/${pad(Math.floor(Math.random() * 1000), 4)}`,
        letterNumber: `OUT/${pad(i + 1, 3)}/2026`,
        letterDate: letterDate,
        dateCreated: dateCreated,
        nature: ['Biasa', 'Rahasia'][Math.floor(Math.random() * 2)],
        summary: `Surat Keluar Tanggapan ${i + 1}`,
        from: 'Kepala Dinas',
        to: `Instansi Tujuan ${String.fromCharCode(65 + (i % 5))}`,
        handler: HANDLER,
        note: 'Srikandi',
        classificationCode: '005',
      }
    });
  }
}

async function main() {
  console.log('Starting seed...');
  await seedIncomingLetters(17);
  await seedOutgoingLetters(13);
  await seedIncomingInvitations(15);
  console.log('Seeding completed.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
