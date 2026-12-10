import { getOwnedTrip } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { buildTripCalendar } from "@/lib/ics";

/**
 * iCalendar download of a trip's itinerary, owner-scoped: anyone else (or an
 * unknown trip id) gets the same 404, so the route never reveals whether a
 * trip exists.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const trip = await getOwnedTrip(id);
  if (!trip) {
    return new Response("Not found", { status: 404 });
  }

  const days = await prisma.itineraryDay.findMany({
    where: { tripId: trip.id },
    orderBy: { dayNumber: "asc" },
    include: { activities: { orderBy: { order: "asc" } } },
  });

  const ics = buildTripCalendar(trip, days);

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="itinerary-${trip.id}.ics"`,
    },
  });
}
