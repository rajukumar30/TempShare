import type { SocketNotifyPayload } from "@/types";

export async function notifySocketServer(
  payload: SocketNotifyPayload
): Promise<void> {
  const baseUrl =
    process.env.SOCKET_SERVER_URL ?? process.env.NEXT_PUBLIC_SOCKET_URL;
  const secret = process.env.SOCKET_SERVER_SECRET;

  if (!baseUrl || !secret) {
    if (process.env.NODE_ENV === "development") {
      console.warn("Socket server not configured, skipping notify");
    }
    return;
  }

  try {
    await fetch(`${baseUrl.replace(/\/$/, "")}/notify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    console.error("Failed to notify socket server:", error);
  }
}
