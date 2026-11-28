export function estimateReadingMinutes(body: string | null | undefined): number | null {
  const words = body?.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu);
  return words?.length ? Math.ceil(words.length / 220) : null;
}
