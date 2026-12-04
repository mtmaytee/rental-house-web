"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, UserCreate } from "@/lib/api";

export default function UsersPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState<UserCreate>({
    role: "TENANT",
    full_name: "",
    phone: "",
  });

  const { data: users, isLoading, error } = useQuery({
    queryKey: ["users"],
    queryFn: () => api.listUsers(),
  });

  const createMut = useMutation({
    mutationFn: api.createUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      setForm({ role: "TENANT", full_name: "", phone: "" });
    },
  });

  const deleteMut = useMutation({
    mutationFn: api.deleteUser,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  });

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">ผู้ใช้ (เจ้าของ / ผู้เช่า)</h1>

      <div className="mt-6 grid gap-3 rounded border p-4">
        <h2 className="font-semibold">เพิ่มผู้ใช้ใหม่</h2>
        <select
          className="rounded border bg-transparent p-2"
          value={form.role}
          onChange={(e) =>
            setForm({ ...form, role: e.target.value as "LANDLORD" | "TENANT" })
          }
        >
          <option value="TENANT">ผู้เช่า</option>
          <option value="LANDLORD">เจ้าของบ้าน</option>
        </select>
        <input
          className="rounded border bg-transparent p-2"
          placeholder="ชื่อ-นามสกุล"
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
        />
        <input
          className="rounded border bg-transparent p-2"
          placeholder="เบอร์โทร"
          value={form.phone ?? ""}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
        <button
          className="rounded bg-blue-600 p-2 text-white disabled:opacity-50"
          disabled={!form.full_name || createMut.isPending}
          onClick={() =>
            createMut.mutate({ ...form, phone: form.phone || null })
          }
        >
          {createMut.isPending ? "กำลังบันทึก..." : "บันทึก"}
        </button>
        {createMut.isError && (
          <p className="text-red-500">บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง</p>
        )}
      </div>

      <div className="mt-8">
        {isLoading && <p>กำลังโหลด...</p>}
        {error && <p className="text-red-500">โหลดข้อมูลไม่ได้</p>}
        <ul className="grid gap-2">
          {users?.map((u) => (
            <li
              key={u.user_id}
              className="flex items-center justify-between rounded border p-3"
            >
              <div>
                <div className="font-medium">{u.full_name}</div>
                <div className="text-sm opacity-70">
                  {u.role === "LANDLORD" ? "เจ้าของบ้าน" : "ผู้เช่า"}
                  {u.phone ? ` · ${u.phone}` : ""}
                </div>
              </div>
              <button
                className="text-sm text-red-500"
                onClick={() => {
                  if (confirm(`ลบ ${u.full_name}?`)) deleteMut.mutate(u.user_id);
                }}
              >
                ลบ
              </button>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}