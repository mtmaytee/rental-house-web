"use client";

import { useState } from "react";
import DatePicker from "@/components/DatePicker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  api,
  ContractStatus,
  ContractUpdate,
  DepositStatus,
} from "@/lib/api";

const STATUS_LABEL: Record<ContractStatus, string> = {
  ACTIVE: "มีผลอยู่",
  EXPIRED: "หมดอายุ",
  TERMINATED: "ยกเลิกสัญญา",
};

const DEPOSIT_LABEL: Record<DepositStatus, string> = {
  HELD: "ถือเงินมัดจำ",
  REFUNDED: "คืนแล้ว",
  FORFEITED: "ริบเงินมัดจำ",
};

const input =
  "rounded border border-gray-500 bg-transparent p-2 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none";
const field = "grid gap-1 text-sm";

const emptyForm = {
  property_id: "",
  tenant_id: "",
  signed_location: "",
  signed_date: "",
  actual_move_in_date: "",
  start_date: "",
  end_date: "",
  monthly_rent: "10000",
  deposit_amount: "10000",
  advance_months: "1",
  payment_due_day: "1",
  witness1: "",
  witness2: "",
};

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

const fmtMoney = (s: string) => Number(s).toLocaleString();

export default function ContractsPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(emptyForm);

  const contracts = useQuery({
    queryKey: ["contracts"],
    queryFn: api.listContracts,
  });
  const properties = useQuery({
    queryKey: ["properties"],
    queryFn: api.listProperties,
  });
  const users = useQuery({
    queryKey: ["users"],
    queryFn: () => api.listUsers(),
  });

  const tenants = users.data?.filter((u) => u.role === "TENANT") ?? [];
  const availableProps =
    properties.data?.filter((p) => p.status === "AVAILABLE") ?? [];

  const userName = (id: number) =>
    users.data?.find((u) => u.user_id === id)?.full_name ?? `#${id}`;
  const houseNo = (id: number) =>
    properties.data?.find((p) => p.property_id === id)?.house_no ?? `#${id}`;

  // เจ้าของบ้านเติมอัตโนมัติจากทรัพย์สินที่เลือก
  const selectedProp = properties.data?.find(
    (p) => String(p.property_id) === form.property_id
  );
  const landlordId = selectedProp?.owner_id;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["contracts"] });
    qc.invalidateQueries({ queryKey: ["properties"] });
  };

  const createMut = useMutation({
    mutationFn: api.createContract,
    onSuccess: () => {
      refresh();
      setForm(emptyForm);
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ContractUpdate }) =>
      api.updateContract(id, data),
    onSuccess: refresh,
  });

  const deleteMut = useMutation({
    mutationFn: api.deleteContract,
    onSuccess: refresh,
  });

  const set = (k: keyof typeof emptyForm, v: string) =>
    setForm({ ...form, [k]: v });

  const canSubmit =
    form.property_id &&
    landlordId &&
    form.tenant_id &&
    form.signed_date &&
    form.actual_move_in_date &&
    form.start_date &&
    form.end_date &&
    form.witness1.trim() &&
    form.witness2.trim() &&
    !createMut.isPending;

  const submit = () => {
    if (!landlordId) return;
    createMut.mutate({
      property_id: Number(form.property_id),
      landlord_id: landlordId,
      tenant_id: Number(form.tenant_id),
      signed_location: form.signed_location.trim() || null,
      signed_date: form.signed_date,
      actual_move_in_date: form.actual_move_in_date,
      start_date: form.start_date,
      end_date: form.end_date,
      monthly_rent: form.monthly_rent || "0",
      deposit_amount: form.deposit_amount || "0",
      advance_months: Number(form.advance_months || 0),
      payment_due_day: Number(form.payment_due_day),
      witnesses: [
        { full_name: form.witness1.trim(), signature_order: 1 },
        { full_name: form.witness2.trim(), signature_order: 2 },
      ],
    });
  };

  const changeStatus = (id: number, status: ContractStatus) => {
    if (status === "TERMINATED") {
      const reason = window.prompt("เหตุผลที่ยกเลิกสัญญา");
      if (reason === null) return;
      updateMut.mutate({
        id,
        data: { status, termination_reason: reason.trim() || null },
      });
    } else {
      updateMut.mutate({ id, data: { status } });
    }
  };

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">สัญญาเช่า</h1>

      <div className="mt-6 grid gap-3 rounded border p-4">
        <h2 className="font-semibold">สร้างสัญญาใหม่</h2>

        <label className={field}>
          ทรัพย์สิน (แสดงเฉพาะที่ว่าง)
          <select
            className={input}
            value={form.property_id}
            onChange={(e) => set("property_id", e.target.value)}
          >
            <option value="">-- เลือกทรัพย์สิน --</option>
            {availableProps.map((p) => (
              <option key={p.property_id} value={p.property_id}>
                บ้านเลขที่ {p.house_no}
                {p.road ? ` ถ.${p.road}` : ""}
              </option>
            ))}
          </select>
        </label>
        {properties.data && availableProps.length === 0 && (
          <p className="text-sm text-yellow-500">
            ไม่มีทรัพย์สินที่ว่าง ไปเพิ่มที่หน้า /properties
            หรือเปลี่ยนสถานะเป็น "ว่าง" ก่อน
          </p>
        )}

        <div className={field}>
          เจ้าของบ้าน (เติมจากทรัพย์สิน)
          <input
            className={input}
            readOnly
            value={landlordId ? userName(landlordId) : ""}
            placeholder="เลือกทรัพย์สินก่อน"
          />
        </div>

        <label className={field}>
          ผู้เช่า
          <select
            className={input}
            value={form.tenant_id}
            onChange={(e) => set("tenant_id", e.target.value)}
          >
            <option value="">-- เลือกผู้เช่า --</option>
            {tenants.map((t) => (
              <option key={t.user_id} value={t.user_id}>
                {t.full_name}
              </option>
            ))}
          </select>
        </label>
        {users.data && tenants.length === 0 && (
          <p className="text-sm text-yellow-500">
            ยังไม่มีผู้เช่า ไปเพิ่มที่หน้า /users ก่อน
          </p>
        )}

        <label className={field}>
          สถานที่ทำสัญญา
          <input
            className={input}
            value={form.signed_location}
            onChange={(e) => set("signed_location", e.target.value)}
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
  <DatePicker
    label="วันที่ทำสัญญา"
    value={form.signed_date}
    onChange={(v) => set("signed_date", v)}
  />
  <DatePicker
    label="วันที่เข้าอยู่จริง"
    value={form.actual_move_in_date}
    onChange={(v) => set("actual_move_in_date", v)}
  />
  <DatePicker
    label="วันเริ่มสัญญา"
    value={form.start_date}
    onChange={(v) => set("start_date", v)}
  />
  <DatePicker
    label="วันสิ้นสุดสัญญา"
    value={form.end_date}
    minDate={form.start_date}
    onChange={(v) => set("end_date", v)}
  />
</div>

        <div className="grid grid-cols-2 gap-3">
          <label className={field}>
            ค่าเช่าต่อเดือน (บาท)
            <input type="number" min="0" className={input} value={form.monthly_rent}
              onChange={(e) => set("monthly_rent", e.target.value)} />
          </label>
          <label className={field}>
            เงินมัดจำ (บาท)
            <input type="number" min="0" className={input} value={form.deposit_amount}
              onChange={(e) => set("deposit_amount", e.target.value)} />
          </label>
          <label className={field}>
            ค่าเช่าล่วงหน้า (เดือน)
            <input type="number" min="0" className={input} value={form.advance_months}
              onChange={(e) => set("advance_months", e.target.value)} />
          </label>
          <label className={field}>
            ครบกำหนดจ่ายทุกวันที่ (1-31)
            <input type="number" min="1" max="31" className={input} value={form.payment_due_day}
              onChange={(e) => set("payment_due_day", e.target.value)} />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className={field}>
            พยานคนที่ 1
            <input className={input} value={form.witness1}
              onChange={(e) => set("witness1", e.target.value)} />
          </label>
          <label className={field}>
            พยานคนที่ 2
            <input className={input} value={form.witness2}
              onChange={(e) => set("witness2", e.target.value)} />
          </label>
        </div>

        <button
          className="rounded bg-blue-600 p-2 text-white disabled:opacity-50"
          disabled={!canSubmit}
          onClick={submit}
        >
          {createMut.isPending ? "กำลังบันทึก..." : "สร้างสัญญา"}
        </button>
        {createMut.isError && (
          <p className="whitespace-pre-line text-red-500">
            {createMut.error.message}
          </p>
        )}
      </div>

      <div className="mt-8">
        {contracts.isLoading && <p>กำลังโหลด...</p>}
        {contracts.error && <p className="text-red-500">โหลดข้อมูลไม่ได้</p>}
        {updateMut.isError && (
          <p className="mb-2 whitespace-pre-line text-red-500">
            {updateMut.error.message}
          </p>
        )}
        {deleteMut.isError && (
          <p className="mb-2 whitespace-pre-line text-red-500">
            {deleteMut.error.message}
          </p>
        )}

        <ul className="grid gap-3">
          {contracts.data?.map((c) => (
            <li key={c.contract_id} className="rounded border p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium">
                    สัญญา #{c.contract_id} · บ้านเลขที่ {houseNo(c.property_id)}
                  </div>
                  <div className="text-sm opacity-70">
                    เจ้าของ: {userName(c.landlord_id)} · ผู้เช่า:{" "}
                    {userName(c.tenant_id)}
                  </div>
                  <div className="text-sm opacity-70">
                    {fmtDate(c.start_date)} – {fmtDate(c.end_date)}
                  </div>
                  <div className="text-sm opacity-70">
                    ค่าเช่า {fmtMoney(c.monthly_rent)} บาท/เดือน · มัดจำ{" "}
                    {fmtMoney(c.deposit_amount)} บาท · ครบกำหนดทุกวันที่{" "}
                    {c.payment_due_day}
                  </div>
                  {c.witnesses.length > 0 && (
                    <div className="text-sm opacity-70">
                      พยาน:{" "}
                      {[...c.witnesses]
                        .sort((a, b) => a.signature_order - b.signature_order)
                        .map((w) => w.full_name)
                        .join(", ")}
                    </div>
                  )}
                  {c.termination_reason && (
                    <div className="text-sm text-yellow-500">
                      เหตุผลที่ยกเลิก: {c.termination_reason}
                    </div>
                  )}
                </div>
                <button
                  className="text-sm text-red-500"
                  onClick={() => {
                    if (
  confirm(
    `ลบสัญญา #${c.contract_id}?\n\nข้อมูลค่าเช่า บิลน้ำไฟ การตรวจสภาพห้อง และงานซ่อมของสัญญานี้จะถูกลบด้วยและกู้คืนไม่ได้`
  )
)
  deleteMut.mutate(c.contract_id);
                  }}
                >
                  ลบ
                </button>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
                <label className="flex items-center gap-2">
                  สถานะ:
                  <select
                    className="rounded border border-gray-500 p-1"
                    value={c.status}
                    onChange={(e) =>
                      changeStatus(c.contract_id, e.target.value as ContractStatus)
                    }
                  >
                    {Object.entries(STATUS_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  เงินมัดจำ:
                  <select
                    className="rounded border border-gray-500 p-1"
                    value={c.deposit_status}
                    onChange={(e) =>
                      updateMut.mutate({
                        id: c.contract_id,
                        data: { deposit_status: e.target.value as DepositStatus },
                      })
                    }
                  >
                    {Object.entries(DEPOSIT_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </label>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}