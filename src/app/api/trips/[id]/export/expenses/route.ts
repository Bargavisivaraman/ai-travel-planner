import { getOwnedTrip } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { csvRow } from "@/lib/csv";

/**
 * CSV download of a trip's expenses, owner-scoped: anyone else (or an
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

  const expenses = await prisma.expense.findMany({
    where: { tripId: trip.id },
    orderBy: { date: "asc" },
  });

  let csv = csvRow("Date", "Category", "Description", "Amount", "Currency");
  for (const e of expenses) {
    csv += csvRow(
      e.date.toISOString().slice(0, 10),
      e.category,
      e.description,
      e.amount.toFixed(2),
      trip.currency,
    );
  }

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="expenses-${trip.id}.csv"`,
    },
  });
}
