import type { EventLogView } from "@fz/core/event_log";
import type { FieldEvent } from "../rules/field/events";

/** Returns what a field's log holds past a serial, the oldest first, each event a copy, as the log writes a later one over its record. */
export function eventsSince(
  log: EventLogView<FieldEvent>,
  serial: number,
): readonly FieldEvent[] {
  const events: FieldEvent[] = [];
  log.forEachSince(serial, (event) => {
    events.push({ ...event });
  });
  return events;
}
