import { z } from 'zod';

// Base letter schema
export const createLetterSchema = z.object({
  type: z.enum(['masuk', 'keluar']),
  letterNumber: z.string().min(1).max(100),
  letterDate: z.string().datetime().or(z.string().transform((str) => new Date(str).toISOString())),
  dateReceived: z.string().datetime().optional().or(z.string().transform((str) => str ? new Date(str).toISOString() : null)),
  dateCreated: z.string().datetime().optional().or(z.string().transform((str) => str ? new Date(str).toISOString() : null)),
  nature: z.string().min(1).max(30), // Biasa, Segera, Penting, Rahasia
  summary: z.string().min(1).max(500),
  from: z.string().min(1).max(200),
  to: z.string().min(1).max(200),
  handler: z.string().min(1).max(100),
  note: z.string().max(100).optional(),
  disposition: z.string().max(500).optional(), // Only for incoming
  securityClass: z.string().max(50).optional(), // Only for outgoing
  classificationCode: z.string().max(50).optional(), // Only for outgoing
  serialNumber: z.string().max(50).optional(), // Only for outgoing
  
  // Checkbox flags
  isInvitation: z.boolean().optional(),
  isActionItem: z.boolean().optional(),
});

// Invitation schema
export const invitationSchema = z.object({
  eventDate: z.string().datetime().or(z.string().transform((str) => new Date(str).toISOString())),
  eventTime: z.string().max(20).optional(),
  location: z.string().min(1).max(200),
  notes: z.string().max(500).optional(),
});

// Action item schema
export const actionItemSchema = z.object({
  dueDate: z.string().datetime().or(z.string().transform((str) => new Date(str).toISOString())),
});

// Combined schema for create
export const createLetterWithRelationsSchema = z.object({
  letter: createLetterSchema,
  invitation: invitationSchema.optional(),
  actionItem: actionItemSchema.optional(),
});

// Update schema (all fields optional except those needed for identity)
export const updateLetterSchema = createLetterSchema.partial();

// Query params for list
export const listLettersQuerySchema = z.object({
  type: z.enum(['masuk', 'keluar']).optional(),
  page: z.string().transform(Number).optional(),
  limit: z.string().transform(Number).optional(),
  search: z.string().optional(),
  nature: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

// Type exports
export type CreateLetterInput = z.infer<typeof createLetterSchema>;
export type InvitationInput = z.infer<typeof invitationSchema>;
export type ActionItemInput = z.infer<typeof actionItemSchema>;
export type CreateLetterWithRelationsInput = z.infer<typeof createLetterWithRelationsSchema>;
export type UpdateLetterInput = z.infer<typeof updateLetterSchema>;
export type ListLettersQuery = z.infer<typeof listLettersQuerySchema>;
