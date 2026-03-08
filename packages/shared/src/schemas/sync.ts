import { z } from "zod";

export const SyncOperationSchema = z.enum(["INSERT", "UPDATE", "DELETE"]);
export type SyncOperation = z.infer<typeof SyncOperationSchema>;

export const SYNC_ALLOWED_TABLES = [
  "collection",
  "players",
  "plays",
  "play_participants",
] as const;

export const SyncTableSchema = z.enum(SYNC_ALLOWED_TABLES);
export type SyncTable = z.infer<typeof SyncTableSchema>;

export const SyncQueueItemSchema = z.object({
  id: z.string().uuid(),
  operation: SyncOperationSchema,
  table_name: SyncTableSchema,
  record_id: z.string().uuid(),
  payload: z.record(z.unknown()),
  created_at: z.string().datetime(),
  attempts: z.number().int().default(0),
  last_error: z.string().nullable().optional(),
});

export type SyncQueueItem = z.infer<typeof SyncQueueItemSchema>;

export const SyncRequestSchema = z.object({
  operations: z.array(SyncQueueItemSchema),
  client_id: z.string(),
});

export type SyncRequest = z.infer<typeof SyncRequestSchema>;

export const SyncErrorSchema = z.object({
  record_id: z.string(),
  error: z.string(),
});

export type SyncError = z.infer<typeof SyncErrorSchema>;

export const SyncResponseSchema = z.object({
  processed: z.number().int(),
  errors: z.array(SyncErrorSchema),
});

export type SyncResponse = z.infer<typeof SyncResponseSchema>;

export const BackupSchema = z.object({
  exported_at: z.string().datetime(),
  collection: z.array(z.record(z.unknown())),
  players: z.array(z.record(z.unknown())),
  plays: z.array(z.record(z.unknown())),
  play_participants: z.array(z.record(z.unknown())),
});

export type Backup = z.infer<typeof BackupSchema>;
