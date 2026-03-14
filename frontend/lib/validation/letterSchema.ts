import { z } from 'zod';

const baseLetterSchema = z.object({
  letterNumber: z.string().min(1, 'Nomor surat wajib diisi'),
  letterDate: z.string().min(1, 'Tanggal surat wajib diisi'),
  nature: z.enum(['Biasa', 'Segera', 'Penting', 'Rahasia']),
  summary: z.string().min(1, 'Perihal/Ringkasan wajib diisi'),
  note: z.string().optional(),
});

// Invitation Schema
const invitationSchema = z.object({
  eventDate: z.string().min(1, 'Tanggal acara wajib diisi'),
  eventTime: z.string().optional(),
  location: z.string().min(1, 'Lokasi acara wajib diisi'),
  notes: z.string().optional(),
});

// Action Item Schema
const actionItemSchema = z.object({
  dueDate: z.string().min(1, 'Batas waktu wajib diisi'),
});

// Incoming Letter Schema
export const incomingLetterSchema = baseLetterSchema.extend({
  type: z.literal('masuk'),
  from: z.string().min(1, 'Instansi pengirim wajib diisi'),
  to: z.string().min(1, 'Penerima internal wajib diisi'),
  dateReceived: z.string().min(1, 'Tanggal diterima wajib diisi'),
  disposition: z.string().optional(),
  
  // Dynamic fields checkboxes
  isInvitation: z.boolean().default(false),
  isActionItem: z.boolean().default(false),
  
  // Nested objects (optional based on checkbox, handling in UI/resolver logic)
  invitation: invitationSchema.optional(),
  actionItem: actionItemSchema.optional(),
});

// Outgoing Letter Schema
export const outgoingLetterSchema = baseLetterSchema.extend({
  type: z.literal('keluar'),
  from: z.string().min(1, 'Pengirim internal wajib diisi'),
  to: z.string().min(1, 'Tujuan internal wajib diisi'),
  dateCreated: z.string().min(1, 'Tanggal pembuatan wajib diisi'),
  securityClass: z.string().optional(),
  classificationCode: z.string().optional(),
  serialNumber: z.string().optional(),

  isInvitation: z.boolean().default(false),
  isActionItem: z.boolean().default(false),

  invitation: invitationSchema.optional(),
  actionItem: actionItemSchema.optional(),
});

export type IncomingLetterFormData = z.infer<typeof incomingLetterSchema>;
export type OutgoingLetterFormData = z.infer<typeof outgoingLetterSchema>;
