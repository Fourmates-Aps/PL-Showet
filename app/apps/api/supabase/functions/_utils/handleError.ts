export function handleError(message: string, extra?: unknown): never {
  console.error(`Error: ${message}`, extra);
  throw new Error(`Error: ${message}`);
}
