import { z } from "zod";

export const PlaySchema = z.object({
  id: z.string().uuid(),
  game_id: z.string().uuid(),
  played_at: z.string().datetime(),
  duration_minutes: z.number().int().positive().nullable(),
  location: z.string().nullable(),
  notes: z.string().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  synced_at: z.string().datetime().nullable(),
});

export type Play = z.infer<typeof PlaySchema>;

export const PlayParticipantSchema = z.object({
  id: z.string().uuid(),
  play_id: z.string().uuid(),
  player_id: z.string().uuid(),
  score: z.number().nullable(),
  is_winner: z.boolean(),
});

export type PlayParticipant = z.infer<typeof PlayParticipantSchema>;

export const PlayWithParticipantsSchema = PlaySchema.extend({
  participants: z.array(PlayParticipantSchema),
  game_title: z.string().optional(),
  game_thumbnail_url: z.string().nullable().optional(),
});

export type PlayWithParticipants = z.infer<typeof PlayWithParticipantsSchema>;

export const LogPlayInputSchema = z.object({
  game_id: z.string().uuid(),
  played_at: z.string().datetime(),
  duration_minutes: z.number().int().positive().nullable(),
  location: z.string().nullable(),
  notes: z.string().nullable(),
  participants: z.array(
    z.object({
      player_id: z.string().uuid(),
      score: z.number().nullable(),
      is_winner: z.boolean(),
    })
  ).min(1),
});

export type LogPlayInput = z.infer<typeof LogPlayInputSchema>;
