import { getParentSession, getStudentSession } from "@/lib/auth";
import { subscribeStudentRealtime } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roleHint = searchParams.get("role");

  let studentId: number | null = null;
  if (roleHint === "orang_tua") {
    const parent = await getParentSession();
    studentId = parent?.studentId ?? null;
  } else if (roleHint === "mahasiswa") {
    const student = await getStudentSession();
    studentId = student?.userId ?? null;
  } else {
    const student = await getStudentSession();
    const parent = await getParentSession();
    studentId = student?.userId ?? parent?.studentId ?? null;
  }

  if (!studentId) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // Stream already closed
        }
      };

      send(`event: connected\ndata: ${JSON.stringify({ studentId })}\n\n`);

      const unsubscribe = subscribeStudentRealtime(studentId, (event) => {
        send(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
      });

      const heartbeat = setInterval(() => {
        send(`: keepalive\n\n`);
      }, 20_000);

      cleanup = () => {
        clearInterval(heartbeat);
        unsubscribe();
      };
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
