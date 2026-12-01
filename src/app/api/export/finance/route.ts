import { NextResponse } from "next/server";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { getMonthDateRange } from "@/lib/student-data";

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const month = Number(searchParams.get("month") ?? now.getMonth() + 1);
  const year = Number(searchParams.get("year") ?? now.getFullYear());

  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100
  ) {
    return NextResponse.json({ status: "error", message: "Parameter bulan/tahun tidak valid." }, { status: 400 });
  }

  const { start, end } = getMonthDateRange(year, month);
  const rows = await db
    .select({
      tanggal: transactions.tanggal,
      jenis: transactions.jenis,
      category: transactions.category,
      keterangan: transactions.keterangan,
      nominal: transactions.nominal,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, session.userId),
        gte(transactions.tanggal, start),
        lte(transactions.tanggal, end)
      )
    )
    .orderBy(asc(transactions.tanggal), asc(transactions.id));

  const lines = [
    ["Tanggal", "Jenis", "Kategori", "Keterangan", "Nominal (Rp)"].map(escapeCsvCell).join(","),
    ...rows.map((r) =>
      [
        escapeCsvCell(String(r.tanggal)),
        escapeCsvCell(r.jenis),
        escapeCsvCell(r.category),
        escapeCsvCell(r.keterangan),
        escapeCsvCell(String(Math.round(Number(r.nominal)))),
      ].join(",")
    ),
  ];

  const csvBody = "\uFEFF" + lines.join("\r\n");

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="Laporan_KosCare_${month}_${year}.csv"`,
    },
  });
}
