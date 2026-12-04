"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "หน้าหลัก" },
  { href: "/users", label: "ผู้ใช้" },
  { href: "/properties", label: "ทรัพย์สิน" },
  { href: "/contracts", label: "สัญญา" },
  { href: "/payments", label: "ค่าเช่า" },
  { href: "/utility-bills", label: "น้ำ-ไฟ" },
  { href: "/inspections", label: "ตรวจห้อง" },
  { href: "/maintenance", label: "ซ่อมบำรุง" },
];

export default function NavBar() {
  const pathname = usePathname();

  return (
    <nav className="border-b border-gray-700">
      <div className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-4 py-2 text-sm">
        {LINKS.map((l) => {
          const active =
            l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`whitespace-nowrap rounded px-3 py-1.5 ${
                active
                  ? "bg-blue-600 text-white"
                  : "opacity-70 hover:bg-gray-500/20 hover:opacity-100"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
