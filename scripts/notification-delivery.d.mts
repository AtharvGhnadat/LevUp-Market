/** Runs one locked delivery inside the caller's database transaction. */
export function deliverNext(
  tx: (parts: TemplateStringsArray, ...values: unknown[]) => Promise<unknown[]>,
  messaging: {
    send: (message: {
      token: string;
      data: { notificationId: string };
      webpush: { headers: Record<string, string> };
    }) => Promise<string>;
  },
): Promise<boolean>;
