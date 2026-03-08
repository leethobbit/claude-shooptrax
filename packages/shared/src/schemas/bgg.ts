import { z } from "zod";

export const BggSearchResultSchema = z.object({
  bgg_id: z.string(),
  title: z.string(),
  year: z.number().int().nullable(),
  type: z.string(),
});

export type BggSearchResult = z.infer<typeof BggSearchResultSchema>;

export const BggGameDetailSchema = z.object({
  bgg_id: z.string(),
  title: z.string(),
  description: z.string(),
  year: z.number().int().nullable(),
  min_players: z.number().int().nullable(),
  max_players: z.number().int().nullable(),
  playing_time: z.number().int().nullable(),
  avg_rating: z.number().nullable(),
  bgg_rank: z.number().int().nullable(),
  thumbnail_url: z.string().nullable(),
  image_url: z.string().nullable(),
  categories: z.array(z.string()),
  mechanics: z.array(z.string()),
  designers: z.array(z.string()),
});

export type BggGameDetail = z.infer<typeof BggGameDetailSchema>;
