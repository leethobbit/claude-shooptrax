import { z } from "zod";

export const CollectionStatusSchema = z.enum(["owned", "wishlist", "played_only"]);
export type CollectionStatus = z.infer<typeof CollectionStatusSchema>;

export const CollectionEntrySchema = z.object({
  id: z.string().uuid(),
  game_id: z.string().uuid(),
  status: CollectionStatusSchema,
  added_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  synced_at: z.string().datetime().nullable(),
});

export type CollectionEntry = z.infer<typeof CollectionEntrySchema>;

export const CollectionEntryWithGameSchema = CollectionEntrySchema.extend({
  game_title: z.string(),
  game_bgg_id: z.string(),
  game_year: z.number().int().nullable(),
  game_thumbnail_url: z.string().nullable(),
  game_avg_rating: z.number().nullable(),
  game_bgg_rank: z.number().int().nullable(),
});

export type CollectionEntryWithGame = z.infer<typeof CollectionEntryWithGameSchema>;
