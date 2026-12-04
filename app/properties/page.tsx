"use client";

import AddressSelect from "@/components/AddressSelect";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, PropertyStatus } from "@/lib/api";

const STATUS_LABEL: Record<PropertyStatus, string> = {
  AVAILABLE: "ว่าง",
  RENTED: "มีผู้เช่า",
  MAINTENANCE: "ซ่อมบำรุง",
};

const input =
  "rounded border border-gray-500 bg-transparent p-2 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none";

const emptyForm = {
  owner_id: "",
  house_no: "",
  alley: "",
  road: "",
  subdistrict: "",
  district: "",
  province: "",
  postcode: "",
  parking_slot: "",
  monthly_common_fee: "0",
};

export default function PropertiesPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(emptyForm);

  const { data: properties, isLoading, error } = useQuery({
    queryKey: ["properties"],
    queryFn: api.listProperties,
  });

  // ดึงเฉพาะเจ้าของบ้านมาให้เลือก
  const { data: landlords } = useQuery({
    queryKey: ["users", "LANDLORD"],
    queryFn: () => api.listUsers("LANDLORD"),
  });

  const createMut = useMutation({
    mutationFn: api.createProperty,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["properties"] });
      setForm(emptyForm);
    },
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: PropertyStatus }) =>
      api.updateProperty(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["properties"] }),
  });

  const deleteMut = useMutation({
    mutationFn: api.deleteProperty,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["properties"] }),
  });

  const set = (k: keyof typeof emptyForm, v: string) =>
    setForm({ ...form, [k]: v });

  const nullable = (s: string) => (s.trim() ? s.trim() : null);

  const ownerName = (id: number) =>
    landlords?.find((l) => l.user_id === id)?.full_name ?? `#${id}`;

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">ทรัพย์สิน</h1>

      <div className="mt-6 grid gap-3 rounded border p-4">
        <h2 className="font-semibold">เพิ่มทรัพย์สินใหม่</h2>

        <select
          className={input}
          value={form.owner_id}
          onChange={(e) => set("owner_id", e.target.value)}
        >
          <option value="">-- เลือกเจ้าของบ้าน --</option>
          {landlords?.map((l) => (
            <option key={l.user_id} value={l.user_id}>
              {l.full_name}
            </option>
          ))}
        </select>
        {landlords?.length === 0 && (
          <p className="text-sm text-yellow-500">
            ยังไม่มีเจ้าของบ้าน ไปเพิ่มที่หน้า /users ก่อน
          </p>
        )}

        <input
          className={input}
          placeholder="บ้านเลขที่ *"
          value={form.house_no}
          onChange={(e) => set("house_no", e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
  <input className={input} placeholder="ซอย" value={form.alley}
    onChange={(e) => set("alley", e.target.value)} />
  <input className={input} placeholder="ถนน" value={form.road}
    onChange={(e) => set("road", e.target.value)} />
</div>
<AddressSelect
  value={form}
  onChange={(patch) => setForm({ ...form, ...patch })}
/>
        <input className={input} placeholder="ที่จอดรถ" value={form.parking_slot}
  onChange={(e) => set("parking_slot", e.target.value)} />

        <button
          className="rounded bg-blue-600 p-2 text-white disabled:opacity-50"
          disabled={!form.owner_id || !form.house_no || createMut.isPending}
          onClick={() =>
            createMut.mutate({
              owner_id: Number(form.owner_id),
              house_no: form.house_no.trim(),
              alley: nullable(form.alley),
              road: nullable(form.road),
              subdistrict: nullable(form.subdistrict),
              district: nullable(form.district),
              province: nullable(form.province),
              parking_slot: nullable(form.parking_slot),
              monthly_common_fee: form.monthly_common_fee || "0",
            })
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
          {properties?.map((p) => (
            <li key={p.property_id} className="rounded border p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium">บ้านเลขที่ {p.house_no}</div>
                  <div className="text-sm opacity-70">
                    {[p.alley, p.road, p.subdistrict, p.district, p.province]
                      .filter(Boolean)
                      .join(" ") || "ไม่ระบุที่อยู่"}
                  </div>
                  <div className="text-sm opacity-70">
                    เจ้าของ: {ownerName(p.owner_id)} · ค่าส่วนกลาง{" "}
                    {Number(p.monthly_common_fee).toLocaleString()} บาท
                    {p.parking_slot ? ` · จอดรถ ${p.parking_slot}` : ""}
                  </div>
                </div>
                <button
                  className="text-sm text-red-500"
                  onClick={() => {
                    if (confirm(`ลบบ้านเลขที่ ${p.house_no}?`))
                      deleteMut.mutate(p.property_id);
                  }}
                >
                  ลบ
                </button>
              </div>

              <div className="mt-2 flex items-center gap-2 text-sm">
                <span>สถานะ:</span>
                <select
                  className="rounded border border-gray-500 p-1"
                  value={p.status}
                  onChange={(e) =>
                    statusMut.mutate({
                      id: p.property_id,
                      status: e.target.value as PropertyStatus,
                    })
                  }
                >
                  {Object.entries(STATUS_LABEL).map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}