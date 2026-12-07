export type Question = { content: string; options: [string, string, string, string]; correctIndex: number; explanation: string };

export const q = (content: string, options: [string, string, string, string], correctIndex: number, explanation: string): Question => ({
  content,
  options,
  correctIndex,
  explanation,
});
