import { z } from "zod";

export const GameSchema = z.object({
  id: z.string().uuid(),
  bgg_id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  year: z.number().int().nullable(),
  geek_rating: z.number().nullable(),
  avg_rating: z.number().nullable(),
  voters: z.number().int().nullable(),
  bgg_rank: z.number().int().nullable(),
  thumbnail_url: z.string().nullable(),
  bgg_link: z.string().nullable(),
  source: z.enum(["csv", "api"]),
});

export type Game = z.infer<typeof GameSchema>;

export const GameSearchResultSchema = z.object({
  id: z.string().uuid(),
  bgg_id: z.string(),
  title: z.string(),
  year: z.number().int().nullable(),
  avg_rating: z.number().nullable(),
  bgg_rank: z.number().int().nullable(),
  thumbnail_url: z.string().nullable(),
});

export type GameSearchResult = z.infer<typeof GameSearchResultSchema>;
