/**
 * Minimal iCalendar (RFC 5545) builder for exporting a trip's itinerary as
 * all-day events that Google Calendar, Apple Calendar, and Outlook import.
 */

type IcsActivity = {
  time: string | null;
  title: string;
  location: string | null;
};

type IcsDay = {
  dayNumber: number;
  date: Date | null;
  city: string | null;
  summary: string | null;
  activities: IcsActivity[];
};

type IcsTrip = {
  id: string;
  title: string;
  startDate: Date | null;
  updatedAt: Date;
};

/** Escapes text per RFC 5545: backslash, semicolon, comma, and newlines. */
export function icsEscape(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Folds a content line at 74 octet-ish chars with CRLF + space (RFC 5545 §3.1). */
export function foldLine(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    parts.push(rest.slice(0, 74));
    rest = " " + rest.slice(74);
  }
  parts.push(rest);
  return parts.join("\r\n");
}

function dateValue(d: Date): string {
  return d.toISOString().slice(0, 10).replace(/-/g, "");
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86_400_000);
}

/**
 * Resolves the calendar date of a day: its own date wins, else it is counted
 * from the trip's start date (day 1 = start date). Null means the day cannot
 * be placed on a calendar and is left out of the export.
 */
export function resolveDayDate(trip: IcsTrip, day: IcsDay): Date | null {
  if (day.date) return day.date;
  if (trip.startDate) return addDays(trip.startDate, day.dayNumber - 1);
  return null;
}

/** Builds the VCALENDAR document. Days without a resolvable date are skipped. */
export function buildTripCalendar(trip: IcsTrip, days: IcsDay[]): string {
  const stamp = trip.updatedAt.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wanderlust//Trip Itinerary//EN",
    "CALSCALE:GREGORIAN",
  ];

  for (const day of [...days].sort((a, b) => a.dayNumber - b.dayNumber)) {
    const date = resolveDayDate(trip, day);
    if (!date) continue;

    const title = [`Day ${day.dayNumber}`, day.city ?? day.summary]
      .filter(Boolean)
      .join(": ");
    const description = day.activities
      .map((a) => [a.time, a.title, a.location ? `@ ${a.location}` : null]
        .filter(Boolean)
        .join(" "))
      .join("\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:${trip.id}-day-${day.dayNumber}@wanderlust`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dateValue(date)}`,
      `DTEND;VALUE=DATE:${dateValue(addDays(date, 1))}`,
      `SUMMARY:${icsEscape(`${trip.title} · ${title}`)}`,
    );
    if (description) {
      lines.push(`DESCRIPTION:${icsEscape(description)}`);
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
