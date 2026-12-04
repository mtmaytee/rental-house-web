"use client";

const MONTHS = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];

// ช่วงปีคงที่ ไม่เรียกเวลาปัจจุบันตอน render
const YEARS = Array.from({ length: 26 }, (_, i) => 2020 + i); // 2020-2045

const sel =
  "rounded border border-gray-500 bg-transparent p-2 focus:border-blue-500 focus:outline-none";

export default function MonthPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string; // YYYY-MM-01 หรือ "" ถ้ายังไม่ได้เลือก
  onChange: (value: string) => void;
}) {
  const [y, m] = value ? value.split("-").map(Number) : [0, 0];

  const years = y && !YEARS.includes(y) ? [...YEARS, y].sort() : YEARS;

  const update = (ny: number, nm: number) =>
    onChange(`${ny}-${String(nm).padStart(2, "0")}-01`);

  return (
    <div className="grid gap-1 text-sm">
      <span>{label}</span>
      <div className="grid grid-cols-2 gap-2">
        <select
          className={sel}
          value={m || ""}
          onChange={(e) => update(y || YEARS[0], Number(e.target.value))}
        >
          {!m && <option value="">เดือน</option>}
          {MONTHS.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
        <select
          className={sel}
          value={y || ""}
          onChange={(e) => update(Number(e.target.value), m || 1)}
        >
          {!y && <option value="">ปี</option>}
          {years.map((yr) => (
            <option key={yr} value={yr}>
              {yr + 543}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}