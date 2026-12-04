"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import DatePicker from "@/components/DatePicker";
import { api, InspectionType } from "@/lib/api";
import { isUrl, useContractLookup } from "@/lib/lookups";

const TYPE_LABEL: Record<InspectionType, string> = {
  MOVE_IN: "ก่อนเข้าอยู่",
  PERIODIC: "ตรวจระหว่างอยู่",
  MOVE_OUT: "ก่อนย้ายออก",
};

const ITEMS = [
  { key: "wall", label: "ผนัง/สี" },
  { key: "floor", label: "พื้น" },
  { key: "door_window", label: "ประตู/หน้าต่าง" },
  { key: "bathroom", label: "ห้องน้ำ" },
  { key: "electric", label: "ระบบไฟฟ้า" },
  { key: "plumbing", label: "ระบบประปา" },
  { key: "furniture", label: "เฟอร์นิเจอร์/เครื่องใช้ไฟฟ้า" },
];

const COND_LABEL: Record<string, string> = {
  GOOD: "ดี",
  FAIR: "พอใช้",
  DAMAGED: "ชำรุด",
};
const COND_COLOR: Record<string, string> = {
  GOOD: "text-green-500",
  FAIR: "text-yellow-500",
  DAMAGED: "text-red-500",
};

const input =
  "rounded border border-gray-500 bg-transparent p-2 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none";
const field = "grid gap-1 text-sm";

const defaultChecklist = (): Record<string, string> =>
  Object.fromEntries(ITEMS.map((i) => [i.key, "GOOD"]));

const emptyForm = {
  contract_id: "",
  inspection_type: "MOVE_IN" as InspectionType,
  inspection_date: "",
  damage_cost: "0",
  attachment_url: "",
  notes: "",
};

const fmtDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function InspectionsPage() {
  const qc = useQueryClient();
  const { contracts, contractLabel } = useContractLookup();
  const [form, setForm] = useState(emptyForm);
  const [checklist, setChecklist] = useState(defaultChecklist);
  const [fContract, setFContract] = useState("");

  const inspections = useQuery({
    queryKey: ["inspections", fContract],
    queryFn: () => api.listInspections(fContract ? Number(fContract) : undefined),
  });

  const createMut = useMutation({
    mutationFn: api.createInspection,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inspections"] });
      setForm(emptyForm);
      setChecklist(defaultChecklist());
    },
  });

  const deleteMut = useMutation({
    mutationFn: api.deleteInspection,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["inspections"] }),
  });

  const set = (k: keyof typeof emptyForm, v: string) =>
    setForm({ ...form, [k]: v });

  const urlOk =
    !form.attachment_url.trim() || isUrl(form.attachment_url.trim());
  const costOk = Number(form.damage_cost || 0) >= 0;
  const canSubmit =
    form.contract_id &&
    form.inspection_date &&
    urlOk &&
    costOk &&
    !createMut.isPending;

  const submit = () =>
    createMut.mutate({
      contract_id: Number(form.contract_id),
      inspection_type: form.inspection_type,
      inspection_date: form.inspection_date,
      checklist_json: checklist,
      attachment_url: form.attachment_url.trim() || null,
      damage_cost: form.damage_cost || "0",
      notes: form.notes.trim() || null,
    });

  const labelOf = (key: string) =>
    ITEMS.find((i) => i.key === key)?.label ?? key;

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">ตรวจสภาพห้อง</h1>

      <div className="mt-6 grid gap-3 rounded border p-4">
        <h2 className="font-semibold">บันทึกการตรวจใหม่</h2>

        <label className={field}>
          สัญญา
          <select
            className={input}
            value={form.contract_id}
            onChange={(e) => set("contract_id", e.target.value)}
          >
            <option value="">-- เลือกสัญญา --</option>
            {contracts.map((c) => (
              <option key={c.contract_id} value={c.contract_id}>
                {contractLabel(c.contract_id)}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className={field}>
            ประเภทการตรวจ
            <select
              className={input}
              value={form.inspection_type}
              onChange={(e) => set("inspection_type", e.target.value)}
            >
              {Object.entries(TYPE_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <DatePicker
            label="วันที่ตรวจ"
            value={form.inspection_date}
            onChange={(v) => set("inspection_date", v)}
          />
        </div>

        <div className="grid gap-2 rounded border border-gray-600 p-3">
          <div className="text-sm font-medium">เช็กลิสต์สภาพห้อง</div>
          {ITEMS.map((i) => (
            <div
              key={i.key}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span>{i.label}</span>
              <select
                className="rounded border border-gray-500 p-1"
                value={checklist[i.key]}
                onChange={(e) =>
                  setChecklist({ ...checklist, [i.key]: e.target.value })
                }
              >
                {Object.entries(COND_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <label className={field}>
          ค่าความเสียหาย (บาท)
          <input
            type="number"
            min="0"
            className={input}
            value={form.damage_cost}
            onChange={(e) => set("damage_cost", e.target.value)}
          />
        </label>

        <label className={field}>
          ลิงก์รูป/เอกสารแนบ (ไม่บังคับ)
          <input
            className={input}
            placeholder="https://..."
            value={form.attachment_url}
            onChange={(e) => set("attachment_url", e.target.value)}
          />
        </label>
        {!urlOk && (
          <p className="text-sm text-yellow-500">
            ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://
          </p>
        )}

        <label className={field}>
          หมายเหตุ
          <textarea
            className={input}
            rows={2}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </label>

        <button
          className="rounded bg-blue-600 p-2 text-white disabled:opacity-50"
          disabled={!canSubmit}
          onClick={submit}
        >
          {createMut.isPending ? "กำลังบันทึก..." : "บันทึกการตรวจ"}
        </button>
        {createMut.isError && (
          <p className="whitespace-pre-line text-red-500">
            {createMut.error.message}
          </p>
        )}
      </div>

      <div className="mt-8">
        <select
          className={`${input} w-full text-sm`}
          value={fContract}
          onChange={(e) => setFContract(e.target.value)}
        >
          <option value="">ทุกสัญญา</option>
          {contracts.map((c) => (
            <option key={c.contract_id} value={c.contract_id}>
              {contractLabel(c.contract_id)}
            </option>
          ))}
        </select>

        {inspections.isLoading && <p className="mt-3">กำลังโหลด...</p>}
        {inspections.error && (
          <p className="mt-3 text-red-500">โหลดข้อมูลไม่ได้</p>
        )}
        {inspections.data?.length === 0 && (
          <p className="mt-3 text-sm opacity-70">ยังไม่มีบันทึกการตรวจ</p>
        )}
        {deleteMut.isError && (
          <p className="mt-3 whitespace-pre-line text-red-500">
            {deleteMut.error.message}
          </p>
        )}

        <ul className="mt-3 grid gap-3">
          {inspections.data?.map((r) => (
            <li key={r.inspection_id} className="rounded border p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium">
                    {TYPE_LABEL[r.inspection_type]} ·{" "}
                    {fmtDate(r.inspection_date)}
                  </div>
                  <div className="text-sm opacity-70">
                    {contractLabel(r.contract_id)}
                  </div>
                  <div className="text-sm opacity-70">
                    ค่าความเสียหาย {Number(r.damage_cost).toLocaleString()} บาท
                  </div>
                </div>
                <button
                  className="text-sm text-red-500"
                  onClick={() => {
                    if (confirm("ลบบันทึกการตรวจนี้?"))
                      deleteMut.mutate(r.inspection_id);
                  }}
                >
                  ลบ
                </button>
              </div>

              {r.checklist_json && (
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {Object.entries(r.checklist_json).map(([k, v]) => (
                    <span key={k}>
                      {labelOf(k)}:{" "}
                      <span className={COND_COLOR[String(v)] ?? ""}>
                        {COND_LABEL[String(v)] ?? String(v)}
                      </span>
                    </span>
                  ))}
                </div>
              )}
              {r.notes && (
                <div className="mt-1 text-sm opacity-70">
                  หมายเหตุ: {r.notes}
                </div>
              )}
              {r.attachment_url && isUrl(r.attachment_url) && (
                <a
                  className="mt-1 inline-block text-sm text-blue-500 underline"
                  href={r.attachment_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  ดูไฟล์แนบ
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}