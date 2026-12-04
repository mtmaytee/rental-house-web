"use client";

import { useEffect, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { th } from "react-day-picker/locale";
import "react-day-picker/style.css";

// แปลงเองโดยไม่ใช้ toISOString เพื่อเลี่ยงปัญหาวันเลื่อนจาก timezone
const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;

const fromISO = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const show = (s: string) =>
  fromISO(s).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function DatePicker({
  label,
  value,
  onChange,
  minDate,
}: {
  label: string;
  value: string; // รูปแบบ YYYY-MM-DD หรือ "" ถ้ายังไม่เลือก
  onChange: (value: string) => void;
  minDate?: string; // ห้ามเลือกวันก่อนวันนี้
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // ปิดเมื่อคลิกข้างนอกหรือกด Esc
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const selected = value ? fromISO(value) : undefined;

  return (
    <div className="grid gap-1 text-sm">
      <span>{label}</span>
      <div className="relative" ref={ref}>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between rounded border border-gray-500 bg-transparent p-2 text-left focus:border-blue-500 focus:outline-none"
        >
          <span className={value ? "" : "text-gray-400"}>
            {value ? show(value) : "เลือกวันที่"}
          </span>
          <span aria-hidden>📅</span>
        </button>

        {open && (
          <div className="absolute z-20 mt-1 rounded border border-gray-500 bg-white p-2 text-gray-900 shadow-lg dark:bg-gray-800 dark:text-gray-100">
            <DayPicker
              mode="single"
              locale={th}
              selected={selected}
              defaultMonth={selected}
              onSelect={(d) => {
                if (d) {
                  onChange(toISO(d));
                  setOpen(false);
                }
              }}
              captionLayout="dropdown"
              startMonth={new Date(2020, 0)}
              endMonth={new Date(2045, 11)}
              disabled={minDate ? { before: fromISO(minDate) } : undefined}
            />
          </div>
        )}
      </div>
    </div>
  );
}