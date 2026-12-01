import { EventEmitter } from "node:events";

export type RealtimeEventType =
  | "chat_message"
  | "sos_triggered"
  | "sos_resolved"
  | "journal_submitted"
  | "journal_validated"
  | "care_request_created"
  | "care_request_updated"
  | "finance_updated";

export interface RealtimeEventPayload {
  type: RealtimeEventType;
  studentId: number;
  timestamp: string;
  data?: Record<string, unknown>;
}

const globalBus = globalThis as unknown as {
  koscareRealtimeBus?: EventEmitter;
};

function getBus(): EventEmitter {
  if (!globalBus.koscareRealtimeBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    globalBus.koscareRealtimeBus = emitter;
  }
  return globalBus.koscareRealtimeBus;
}

export function emitStudentRealtimeEvent(
  studentId: number,
  type: RealtimeEventType,
  data?: Record<string, unknown>
): void {
  const payload: RealtimeEventPayload = {
    type,
    studentId,
    timestamp: new Date().toISOString(),
    data,
  };
  getBus().emit(`student:${studentId}`, payload);
}

export function subscribeStudentRealtime(
  studentId: number,
  listener: (event: RealtimeEventPayload) => void
): () => void {
  const bus = getBus();
  const channel = `student:${studentId}`;
  bus.on(channel, listener);
  return () => {
    bus.off(channel, listener);
  };
}
