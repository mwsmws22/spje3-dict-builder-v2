/**
 * Zod schema for the serialised (parent-free) SPJE3 Entry tree.
 *
 * `src/model/dictTypes.ts` stays the gold TypeScript schema — this mirror
 * validates corpus goldens and build output against it at the JSON boundary
 * (Constitution Art. 2). It never invents a second domain shape: unknown keys
 * are rejected and every union closes over the `dictTypes` values.
 */
import { z } from 'zod';

export const TextSchema = z.strictObject({
  text: z.string(),
  style: z.enum(['italic', 'bold']).optional(),
  link: z
    .strictObject({
      term: z.string(),
      reading: z.string(),
    })
    .optional(),
  ruby: z.string().optional(),
});

export const HeadingSchema = z.strictObject({
  term: z.string(),
  reading: z.string(),
});

// Mirrors INDICES / NUMERALS in the gold dictTypes.ts.
const IndexSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

const NumeralSchema = z.union([z.literal('I'), z.literal('II')]);

export const ExampleSchema = z.strictObject({
  jp: z.array(TextSchema),
  en: z.array(TextSchema),
});

type TextNode = z.infer<typeof TextSchema>;
type ExampleNode = z.infer<typeof ExampleSchema>;
type IndexValue = 1 | 2 | 3 | 4 | 5;

export type MeaningNode = {
  definition?: TextNode[] | undefined;
  index?: IndexValue | undefined;
  contents: (TermNode | ExampleNode)[];
};

export type TermNode = {
  jp: TextNode;
  en?: TextNode[] | undefined;
  contents: (ExampleNode | MeaningNode)[] | null;
};

export const MeaningSchema: z.ZodType<MeaningNode> = z.lazy(() =>
  z.strictObject({
    definition: z.array(TextSchema).optional(),
    index: IndexSchema.optional(),
    contents: z.array(z.union([TermSchema, ExampleSchema])),
  }),
);

export const TermSchema: z.ZodType<TermNode> = z.lazy(() =>
  z.union([
    z.strictObject({
      jp: TextSchema,
      en: z.array(TextSchema),
      contents: z.null(),
    }),
    z.strictObject({
      jp: TextSchema,
      en: z.array(TextSchema).optional(),
      contents: z.array(z.union([ExampleSchema, MeaningSchema])),
    }),
  ]),
);

export type SenseNode = {
  definition?: TextNode[] | undefined;
  numeral: 'I' | 'II';
  contents: (TermNode | ExampleNode | MeaningNode)[];
};

export const SenseSchema: z.ZodType<SenseNode> = z.lazy(() =>
  z.strictObject({
    definition: z.array(TextSchema).optional(),
    numeral: NumeralSchema,
    contents: z.array(z.union([TermSchema, ExampleSchema, MeaningSchema])),
  }),
);

export const SectionSchema = z.union([SenseSchema, MeaningSchema]);

export const EntrySchema = HeadingSchema.extend({
  contents: z.array(SectionSchema),
});

export const EntryArraySchema = z.array(EntrySchema);

export function parseEntryArrayJson(text: string): unknown {
  return EntryArraySchema.parse(JSON.parse(text));
}
