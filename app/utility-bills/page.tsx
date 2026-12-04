"use client";

import { useEffect,useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import MonthPicker from "@/components/MonthPicker";
import { api, UtilityType, VerificationStatus } from "@/lib/api";

const TYPE_LABEL: Record<UtilityType, string> = {
  WATER: "ค่าน้ำ",
  ELECTRICITY: "ค่าไฟ",
  PHONE: "ค่าโทรศัพท์",
};

const STATUS_LABEL: Record<VerificationStatus, string> = {
  PENDING_VERIFY: "รอตรวจสอบ",
  VERIFIED: "ยืนยันแล้ว",
  REJECTED: "ปฏิเสธ",
};

const STATUS_COLOR: Record<VerificationStatus, string> = {
  PENDING_VERIFY: "bg-yellow-500/20 text-yellow-500",
  VERIFIED: "bg-green-500/20 text-green-500",
  REJECTED: "bg-red-500/20 text-red-500",
};

const input =
  "rounded border border-gray-500 bg-transparent p-2 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none";
const field = "grid gap-1 text-sm";

const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
};

const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const fmtMonth = (s: string) =>
  parse(s).toLocaleDateString("th-TH", { month: "long", year: "numeric" });
const isUrl = (s: string) => /^https?:\/\//i.test(s);

export default function UtilityBillsPage() {
  const qc = useQueryClient();

  const [form, setForm] = useState({
    contract_id: "",
    billing_month: "",
    utility_type: "WATER" as UtilityType,
    amount: "",
    receipt_url: "",
    note: "",
  });
  const [fContract, setFContract] = useState("");
  const [fType, setFType] = useState("");
  const [fStatus, setFStatus] = useState("");
  // ตั้งเดือนปัจจุบันหลังหน้าโหลดในเบราว์เซอร์ (ไม่ใช่ตอน prerender)
  useEffect(() => {
    const d = new Date();
    const cur = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
    setForm((f) => (f.billing_month ? f : { ...f, billing_month: cur }));
  }, []);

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

  const bills = useQuery({
    queryKey: ["utility-bills", fContract, fType, fStatus],
    queryFn: () =>
      api.listUtilityBills({
        contract_id: fContract ? Number(fContract) : undefined,
        utility_type: (fType || undefined) as UtilityType | undefined,
        verification_status: (fStatus || undefined) as
          | VerificationStatus
          | undefined,
      }),
  });

  const userName = (uid: number) =>
    users.data?.find((u) => u.user_id === uid)?.full_name ?? `#${uid}`;
  const houseNo = (pid: number) =>
    properties.data?.find((p) => p.property_id === pid)?.house_no ?? `#${pid}`;
  const contractLabel = (cid: number) => {
    const c = contracts.data?.find((x) => x.contract_id === cid);
    return c
      ? `#${cid} · บ้านเลขที่ ${houseNo(c.property_id)} · ${userName(c.tenant_id)}`
      : `#${cid}`;
  };

  const refresh = () =>
    qc.invalidateQueries({ queryKey: ["utility-bills"] });

  const createMut = useMutation({
    mutationFn: api.createUtilityBill,
    onSuccess: () => {
      refresh();
      setForm({ ...form, amount: "", receipt_url: "", note: "" });
    },
  });

  const verifyMut = useMutation({
    mutationFn: (v: {
      id: number;
      status: "VERIFIED" | "REJECTED";
      note?: string | null;
    }) =>
      api.verifyUtilityBill(v.id, {
        verification_status: v.status,
        note: v.note,
      }),
    onSuccess: refresh,
  });

  const deleteMut = useMutation({
    mutationFn: api.deleteUtilityBill,
    onSuccess: refresh,
  });

  const set = (k: keyof typeof form, v: string) =>
    setForm({ ...form, [k]: v });

  const urlOk = !form.receipt_url.trim() || isUrl(form.receipt_url.trim());
  const canSubmit =
    form.contract_id && form.billing_month && urlOk && !createMut.isPending;
      
  const submit = () =>
    createMut.mutate({
      contract_id: Number(form.contract_id),
      billing_month: form.billing_month,
      utility_type: form.utility_type,
      amount: form.amount || null,
      receipt_url: form.receipt_url.trim() || null,
      note: form.note.trim() || null,
    });

  const reject = (id: number) => {
    const note = window.prompt("เหตุผลที่ปฏิเสธบิล");
    if (note === null) return;
    verifyMut.mutate({ id, status: "REJECTED", note: note.trim() || null });
  };

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">บิลสาธารณูปโภค</h1>

      <div className="mt-6 grid gap-3 rounded border p-4">
        <h2 className="font-semibold">บันทึกบิลใหม่</h2>

        <label className={field}>
          สัญญา
          <select
            className={input}
            value={form.contract_id}
            onChange={(e) => set("contract_id", e.target.value)}
          >
            <option value="">-- เลือกสัญญา --</option>
            {contracts.data?.map((c) => (
              <option key={c.contract_id} value={c.contract_id}>
                {contractLabel(c.contract_id)}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <MonthPicker
            label="ประจำเดือน"
            value={form.billing_month}
            onChange={(v) => set("billing_month", v)}
          />
          <label className={field}>
            ประเภท
            <select
              className={input}
              value={form.utility_type}
              onChange={(e) => set("utility_type", e.target.value)}
            >
              {Object.entries(TYPE_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className={field}>
          จำนวนเงิน (บาท) ไม่บังคับ
          <input
            type="number"
            min="0"
            className={input}
            value={form.amount}
            onChange={(e) => set("amount", e.target.value)}
          />
        </label>

        <label className={field}>
          ลิงก์ใบเสร็จ (ไม่บังคับ)
          <input
            className={input}
            placeholder="https://..."
            value={form.receipt_url}
            onChange={(e) => set("receipt_url", e.target.value)}
          />
        </label>
        {!urlOk && (
          <p className="text-sm text-yellow-500">
            ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://
          </p>
        )}

        <label className={field}>
          หมายเหตุ
          <input
            className={input}
            value={form.note}
            onChange={(e) => set("note", e.target.value)}
          />
        </label>

        <button
          className="rounded bg-blue-600 p-2 text-white disabled:opacity-50"
          disabled={!canSubmit}
          onClick={submit}
        >
          {createMut.isPending ? "กำลังบันทึก..." : "บันทึกบิล"}
        </button>
        {createMut.isError && (
          <p className="whitespace-pre-line text-red-500">
            {createMut.error.message}
          </p>
        )}
      </div>

      <div className="mt-8">
        <div className="grid grid-cols-3 gap-3 text-sm">
          <select className={input} value={fContract}
            onChange={(e) => setFContract(e.target.value)}>
            <option value="">ทุกสัญญา</option>
            {contracts.data?.map((c) => (
              <option key={c.contract_id} value={c.contract_id}>
                สัญญา #{c.contract_id}
              </option>
            ))}
          </select>
          <select className={input} value={fType}
            onChange={(e) => setFType(e.target.value)}>
            <option value="">ทุกประเภท</option>
            {Object.entries(TYPE_LABEL).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <select className={input} value={fStatus}
            onChange={(e) => setFStatus(e.target.value)}>
            <option value="">ทุกสถานะ</option>
            {Object.entries(STATUS_LABEL).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>

        {bills.isLoading && <p className="mt-3">กำลังโหลด...</p>}
        {bills.error && <p className="mt-3 text-red-500">โหลดข้อมูลไม่ได้</p>}
        {bills.data?.length === 0 && (
          <p className="mt-3 text-sm opacity-70">ไม่พบบิล</p>
        )}
        {verifyMut.isError && (
          <p className="mt-3 whitespace-pre-line text-red-500">
            {verifyMut.error.message}
          </p>
        )}
        {deleteMut.isError && (
          <p className="mt-3 whitespace-pre-line text-red-500">
            {deleteMut.error.message}
          </p>
        )}

        <ul className="mt-3 grid gap-2">
          {bills.data?.map((b) => (
            <li key={b.bill_id} className="rounded border p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium">
                    {TYPE_LABEL[b.utility_type]} · {fmtMonth(b.billing_month)}
                  </div>
                  <div className="text-sm opacity-70">
                    {contractLabel(b.contract_id)}
                  </div>
                  <div className="text-sm opacity-70">
                    {b.amount !== null
                      ? `${Number(b.amount).toLocaleString()} บาท`
                      : "ยังไม่ระบุยอด"}
                  </div>
                  {b.receipt_url && isUrl(b.receipt_url) && (
                    <a
                      className="text-sm text-blue-500 underline"
                      href={b.receipt_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      ดูใบเสร็จ
                    </a>
                  )}
                  {b.note && (
                    <div className="text-sm opacity-70">หมายเหตุ: {b.note}</div>
                  )}
                </div>
                <span
                  className={`whitespace-nowrap rounded px-2 py-1 text-xs ${STATUS_COLOR[b.verification_status]}`}
                >
                  {STATUS_LABEL[b.verification_status]}
                </span>
              </div>

              <div className="mt-2 flex gap-4 text-sm">
                {b.verification_status !== "VERIFIED" && (
                  <button
                    className="text-green-500"
                    disabled={verifyMut.isPending}
                    onClick={() =>
                      verifyMut.mutate({ id: b.bill_id, status: "VERIFIED" })
                    }
                  >
                    ยืนยัน
                  </button>
                )}
                {b.verification_status !== "REJECTED" && (
                  <button
                    className="text-yellow-500"
                    disabled={verifyMut.isPending}
                    onClick={() => reject(b.bill_id)}
                  >
                    ปฏิเสธ
                  </button>
                )}
                <button
                  className="ml-auto text-red-500"
                  onClick={() => {
                    if (confirm("ลบบิลนี้?")) deleteMut.mutate(b.bill_id);
                  }}
                >
                  ลบ
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}