"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [status, setStatus] = useState("กำลังเชื่อมต่อ...");

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/health/db`)
      .then((res) => res.json())
      .then((data) => setStatus(JSON.stringify(data)))
      .catch((err) => setStatus("เชื่อมต่อไม่ได้: " + err.message));
  }, []);

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">ระบบจัดการบ้านเช่า</h1>
      <p className="mt-4">สถานะ API: {status}</p>
    </main>
  );
}
