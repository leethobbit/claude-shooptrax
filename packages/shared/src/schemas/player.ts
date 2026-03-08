import { z } from "zod";

export const PlayerSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  synced_at: z.string().datetime().nullable(),
});

export type Player = z.infer<typeof PlayerSchema>;
