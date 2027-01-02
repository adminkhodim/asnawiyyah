import { NextResponse } from "next/server";

interface JadwalKegiatanItem {
  id?: string | number;
  kegiatan?: string;
  deskripsi?: string;
  waktu?: string;
  tipe?: string;
  alarm?: string;
  status?: string;
}

function formatDateIcal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function formatTimestampIcal(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeIcalText(str: string | undefined): string {
  if (!str) return "";
  return String(str)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function getByDayFromWaktu(waktu?: string): string | null {
  if (!waktu) return null;
  const lower = waktu.toLowerCase();
  const days: string[] = [];
  if (lower.includes("ahad") || lower.includes("minggu")) days.push("SU");
  if (lower.includes("senin")) days.push("MO");
  if (lower.includes("selasa")) days.push("TU");
  if (lower.includes("rabu")) days.push("WE");
  if (lower.includes("kamis")) days.push("TH");
  if (lower.includes("jumat") || lower.includes("jum'at")) days.push("FR");
  if (lower.includes("sabtu")) days.push("SA");
  return days.length > 0 ? days.join(",") : null;
}

function getAlarmTrigger(alarmCode?: string): string | null {
  switch (alarmCode) {
    case "3_days":
      return "-P3D";
    case "7_days":
      return "-P7D";
    case "2_hours":
      return "-PT2H";
    case "none":
      return null;
    case "1_day":
    default:
      return "-P1D";
  }
}

function getNextDayOfWeek(targetDayIndex: number): Date {
  const now = new Date();
  const result = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    7,
    0,
    0
  );
  const currentDay = result.getDay();
  const diff = (targetDayIndex - currentDay + 7) % 7;
  result.setDate(result.getDate() + diff);
  return result;
}

async function fetchJadwalKegiatan(): Promise<JadwalKegiatanItem[]> {
  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const gasApiUrl = process.env.GAS_WEB_APP_URL || process.env.GAS_API_URL;

  if (supabaseUrl && supabaseKey) {
    try {
      const sbRes = await fetch(
        `${supabaseUrl}/rest/v1/jadwal_kegiatan?status=eq.Aktif&order=urutan.asc`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
          signal: AbortSignal.timeout(2500),
          cache: "no-store",
        }
      );
      if (sbRes.ok) {
        const data = (await sbRes.json()) as unknown;
        if (Array.isArray(data) && data.length > 0) {
          return data as JadwalKegiatanItem[];
        }
      }
    } catch (e) {
      console.warn(
        "Supabase fetch jadwal in ical failed:",
        e instanceof Error ? e.message : e
      );
    }
  }

  if (gasApiUrl) {
    try {
      const gasRes = await fetch(`${gasApiUrl}?action=getJadwalKegiatan`, {
        signal: AbortSignal.timeout(3500),
        cache: "no-store",
      });
      const gasJson = (await gasRes.json()) as { data?: JadwalKegiatanItem[] };
      if (gasJson && Array.isArray(gasJson.data) && gasJson.data.length > 0) {
        return gasJson.data.filter((j) => (j.status || "Aktif") === "Aktif");
      }
    } catch (e2) {
      console.warn(
        "GAS fetch jadwal in ical failed:",
        e2 instanceof Error ? e2.message : e2
      );
    }
  }

  return [];
}

const AGENDA_TETAP = [
  {
    uid: "AGENDA_HARI_SANTRI@asnawiyyah.or.id",
    month: 10,
    day: 22,
    title: "Hari Santri Nasional (HSN)",
    desc: "Apel Akbar Hari Santri Nasional, Kirab Resolusi Jihad, & Refleksi Perjuangan Santri PPTQ Asnawiyyah.",
    alarmDays: 3,
  },
  {
    uid: "AGENDA_HUT_RI@asnawiyyah.or.id",
    month: 8,
    day: 17,
    title: "HUT Kemerdekaan Republik Indonesia",
    desc: "Upacara Bendera Kemerdekaan RI Santri & Dewan Asatidz PPTQ Asnawiyyah.",
    alarmDays: 1,
  },
];

export async function GET(): Promise<NextResponse> {
  try {
    const jadwalItems = await fetchJadwalKegiatan();
    const now = new Date();
    const nowStamp = formatTimestampIcal(now);
    const currentYear = now.getFullYear();

    const icsLines: string[] = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//PPTQ Asnawiyyah//Kalender Pesantren v1.0//ID",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Agenda PPTQ Asnawiyyah",
      "X-WR-TIMEZONE:Asia/Jakarta",
      "X-WR-CALDESC:Kalender Resmi Kegiatan Santri\\, Hari Besar Islam\\, & Agenda PPTQ Asnawiyyah Demak",
    ];

    for (const item of AGENDA_TETAP) {
      const startDate = new Date(currentYear, item.month - 1, item.day);
      const endDate = new Date(currentYear, item.month - 1, item.day + 1);

      icsLines.push("BEGIN:VEVENT");
      icsLines.push(`UID:${item.uid}`);
      icsLines.push(`DTSTAMP:${nowStamp}`);
      icsLines.push(`DTSTART;VALUE=DATE:${formatDateIcal(startDate)}`);
      icsLines.push(`DTEND;VALUE=DATE:${formatDateIcal(endDate)}`);
      icsLines.push("RRULE:FREQ=YEARLY");
      icsLines.push(`SUMMARY:${escapeIcalText(item.title)}`);
      icsLines.push(`DESCRIPTION:${escapeIcalText(item.desc)}`);
      icsLines.push(
        `LOCATION:${escapeIcalText("PPTQ Asnawiyyah, Pilangwetan, Kebonagung, Demak")}`
      );
      icsLines.push("URL:https://asnawiyyah.or.id/kehidupan-santri/jadwal-kegiatan");
      icsLines.push("BEGIN:VALARM");
      icsLines.push("ACTION:DISPLAY");
      icsLines.push(
        `DESCRIPTION:Pengingat: ${escapeIcalText(item.title)} - PPTQ Asnawiyyah`
      );
      icsLines.push(`TRIGGER:-P${item.alarmDays || 1}D`);
      icsLines.push("END:VALARM");
      icsLines.push("END:VEVENT");
    }

    const dayMap: Record<string, number> = {
      SU: 0,
      MO: 1,
      TU: 2,
      WE: 3,
      TH: 4,
      FR: 5,
      SA: 6,
    };

    jadwalItems.forEach((item, index) => {
      const uid = `${item.id || `JDW_${index}`}@asnawiyyah.or.id`;
      const title = item.kegiatan || "Agenda Pesantren";
      const desc = `${item.deskripsi || ""}${item.waktu ? ` (Waktu: ${item.waktu})` : ""} - PPTQ Asnawiyyah`;
      const tipe = (item.tipe || "mingguan").toLowerCase();

      if (tipe === "mingguan") {
        const byDay = getByDayFromWaktu(item.waktu);
        if (byDay) {
          const firstDayCode = byDay.split(",")[0];
          const nextDate = getNextDayOfWeek(dayMap[firstDayCode] ?? 0);
          const dtStart = formatDateIcal(nextDate);
          const dtEnd = formatDateIcal(new Date(nextDate.getTime() + 86400000));

          icsLines.push("BEGIN:VEVENT");
          icsLines.push(`UID:${uid}`);
          icsLines.push(`DTSTAMP:${nowStamp}`);
          icsLines.push(`DTSTART;VALUE=DATE:${dtStart}`);
          icsLines.push(`DTEND;VALUE=DATE:${dtEnd}`);
          icsLines.push(`RRULE:FREQ=WEEKLY;BYDAY=${byDay}`);
          icsLines.push(`SUMMARY:${escapeIcalText(title)}`);
          icsLines.push(`DESCRIPTION:${escapeIcalText(desc)}`);
          icsLines.push(`LOCATION:${escapeIcalText("PPTQ Asnawiyyah, Demak")}`);
          icsLines.push(
            "URL:https://asnawiyyah.or.id/kehidupan-santri/jadwal-kegiatan"
          );

          const trigger = getAlarmTrigger(item.alarm);
          if (trigger) {
            icsLines.push("BEGIN:VALARM");
            icsLines.push("ACTION:DISPLAY");
            icsLines.push(
              `DESCRIPTION:Pengingat: ${escapeIcalText(title)} (PPTQ Asnawiyyah)`
            );
            icsLines.push(`TRIGGER:${trigger}`);
            icsLines.push("END:VALARM");
          }

          icsLines.push("END:VEVENT");
        }
      } else if (tipe === "tahunan" || tipe === "bulanan") {
        const eventDate = new Date(currentYear, Math.min(11, index), 1);
        const dtStart = formatDateIcal(eventDate);
        const dtEnd = formatDateIcal(new Date(eventDate.getTime() + 86400000));

        icsLines.push("BEGIN:VEVENT");
        icsLines.push(`UID:${uid}`);
        icsLines.push(`DTSTAMP:${nowStamp}`);
        icsLines.push(`DTSTART;VALUE=DATE:${dtStart}`);
        icsLines.push(`DTEND;VALUE=DATE:${dtEnd}`);
        icsLines.push(`SUMMARY:${escapeIcalText(title)}`);
        icsLines.push(`DESCRIPTION:${escapeIcalText(desc)}`);
        icsLines.push(`LOCATION:${escapeIcalText("PPTQ Asnawiyyah, Demak")}`);
        icsLines.push(
          "URL:https://asnawiyyah.or.id/kehidupan-santri/jadwal-kegiatan"
        );

        const trigger = getAlarmTrigger(item.alarm);
        if (trigger) {
          icsLines.push("BEGIN:VALARM");
          icsLines.push("ACTION:DISPLAY");
          icsLines.push(`DESCRIPTION:Pengingat: ${escapeIcalText(title)}`);
          icsLines.push(`TRIGGER:${trigger}`);
          icsLines.push("END:VALARM");
        }

        icsLines.push("END:VEVENT");
      }
    });

    icsLines.push("END:VCALENDAR");

    return new NextResponse(icsLines.join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'inline; filename="kalender-asnawiyyah.ics"',
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
      },
    });
  } catch (err) {
    console.error("Error generating iCalendar feed:", err);
    return new NextResponse(
      "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//PPTQ Asnawiyyah//Kalender//ID\r\nEND:VCALENDAR",
      {
        status: 500,
        headers: {
          "Content-Type": "text/calendar; charset=utf-8",
        },
      }
    );
  }
}
