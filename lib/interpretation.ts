import { z } from 'zod';

export const interpretation = z.object({
  food: z.string().nullable(),
  grams: z.number().int().positive().max(100000000).nullable(),
  pickupLocation: z.string().max(240).nullable(),
  pickupDay: z.string().date().nullable(),
  pickupHour: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).nullable(),
  question: z.string().max(400).nullable(),
});

export type Interpretation = z.infer<typeof interpretation>;
