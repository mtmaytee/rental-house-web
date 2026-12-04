"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import DatePicker from "@/components/DatePicker";
import { api, PaymentStatus } from "@/lib/api";

const STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: "รอชำระ",
  PARTIAL: "จ่ายบางส่วน",
  PAID: "จ่ายแล้ว",
  OVERDUE: "ค้างชำระ",
  FORFEITED: "ริบ",
};

const STATUS_COLOR: Record<PaymentStatus, string> = {
  PENDING: "bg-gray-500/20 text-gray-400",
  PARTIAL: "bg-yellow-500/20 text-yellow-500",
  PAID: "bg-green-500/20 text-green-500",
  OVERDUE: "bg-red-500/20 text-red-500",
  FORFEITED: "bg-purple-500/20 text-purple-400",
};

const input =
  "rounded border border-gray-500 bg-transparent p-2 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none";

// แปลง YYYY-MM-DD เป็นวันที่ท้องถิ่น (กัน timezone ทำให้วันเลื่อน)
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const fmtDate = (s: string) =>
  parse(s).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const fmtMonth = (s: string) =>
  parse(s).toLocaleDateString("th-TH", { month: "long", year: "numeric" });
const money = (n: number | string) =>
  Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });

export default function PaymentsPage() {
  const qc = useQueryClient();
  const [contractId, setContractId] = useState("");
  const [amount, setAmount] = useState("");
  const [paidDate, setPaidDate] = useState("");
  const [asOf, setAsOf] = useState("");
  const [increment, setIncrement] = useState(false);
  const [notice, setNotice] = useState("");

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

  const id = Number(contractId);

  const payments = useQuery({
    queryKey: ["payments", id],
    queryFn: () => api.listContractPayments(id),
    enabled: !!contractId,
  });

  const summary = useQuery({
    queryKey: ["overdue-summary", id],
    queryFn: () => api.overdueSummary(id),
    enabled: !!contractId,
  });

  const userName = (uid: number) =>
    users.data?.find((u) => u.user_id === uid)?.full_name ?? `#${uid}`;
  const houseNo = (pid: number) =>
    properties.data?.find((p) => p.property_id === pid)?.house_no ?? `#${pid}`;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["payments"] });
    qc.invalidateQueries({ queryKey: ["overdue-summary"] });
  };

  const payMut = useMutation({
    mutationFn: () => api.payRent(id, { amount, paid_date: paidDate }),
    onSuccess: (rows) => {
      refresh();
      setNotice(`บันทึกแล้ว มี ${rows.length} งวดที่ได้รับผลกระทบ`);
      setPaidDate("");
    },
  });

  const overdueMut = useMutation({
    mutationFn: () => api.checkOverdue(asOf || undefined, increment),
    onSuccess: (rows) => {
      refresh();
      setNotice(
        rows.length === 0
          ? "ตรวจแล้ว ไม่มีงวดค้างชำระ"
          : `ตรวจแล้ว พบงวดค้างชำระ ${rows.length} งวด (ทุกสัญญา)`
      );
    },
  });

  const rows = [...(payments.data ?? [])].sort((a, b) =>
    a.billing_month.localeCompare(b.billing_month)
  );
  const totalDue = rows.reduce((s, r) => s + Number(r.amount_due), 0);
  const totalPaid = rows.reduce((s, r) => s + Number(r.amount_paid), 0);

  const onSelectContract = (v: string) => {
    setContractId(v);
    setNotice("");
    const c = contracts.data?.find((x) => String(x.contract_id) === v);
    setAmount(c ? String(Number(c.monthly_rent)) : "");
  };

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">ค่าเช่ารายเดือน</h1>

      <label className="mt-6 grid gap-1 text-sm">
        เลือกสัญญา
        <select
          className={input}
          value={contractId}
          onChange={(e) => onSelectContract(e.target.value)}
        >
          <option value="">-- เลือกสัญญา --</option>
          {contracts.data?.map((c) => (
            <option key={c.contract_id} value={c.contract_id}>
              #{c.contract_id} · บ้านเลขที่ {houseNo(c.property_id)} ·{" "}
              {userName(c.tenant_id)}
            </option>
          ))}
        </select>
      </label>

      {notice && <p className="mt-3 text-sm text-green-500">{notice}</p>}

      {contractId && (
        <>
          <div className="mt-6 grid gap-3 rounded border p-4">
            <h2 className="font-semibold">บันทึกการจ่ายเงิน</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm">
                จำนวนเงิน (บาท)
                <input
                  type="number"
                  min="0"
                  className={input}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              <DatePicker
                label="วันที่จ่าย"
                value={paidDate}
                onChange={setPaidDate}
              />
            </div>
            <button
              className="rounded bg-blue-600 p-2 text-white disabled:opacity-50"
              disabled={!amount || Number(amount) <= 0 || !paidDate || payMut.isPending}
              onClick={() => payMut.mutate()}
            >
              {payMut.isPending ? "กำลังบันทึก..." : "บันทึกการจ่าย"}
            </button>
            {payMut.isError && (
              <p className="whitespace-pre-line text-red-500">
                {payMut.error.message}
              </p>
            )}
          </div>

          <div className="mt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-semibold">งวดค่าเช่า</h2>
              {rows.length > 0 && (
                <div className="text-sm opacity-80">
                  ทั้งหมด {money(totalDue)} · จ่ายแล้ว {money(totalPaid)} ·
                  คงเหลือ {money(totalDue - totalPaid)} บาท
                </div>
              )}
            </div>

            {payments.isLoading && <p className="mt-2">กำลังโหลด...</p>}
            {payments.error && (
              <p className="mt-2 text-red-500">โหลดข้อมูลไม่ได้</p>
            )}
            {payments.data && rows.length === 0 && (
              <p className="mt-2 text-sm text-yellow-500">
                สัญญานี้ยังไม่มีงวดค่าเช่า
              </p>
            )}

            <ul className="mt-2 grid gap-2">
              {rows.map((r) => (
                <li
                  key={r.payment_id}
                  className="flex items-center justify-between gap-3 rounded border p-3"
                >
                  <div>
                    <div className="font-medium">
                      {fmtMonth(r.billing_month)}
                      <span className="ml-2 text-xs opacity-60">
                        {r.payment_type === "ADVANCE_RENT"
                          ? "ล่วงหน้า"
                          : "ปกติ"}
                      </span>
                    </div>
                    <div className="text-sm opacity-70">
                      ครบกำหนด {fmtDate(r.due_date)} · จ่ายแล้ว{" "}
                      {money(r.amount_paid)} / {money(r.amount_due)} บาท
                      {r.paid_date ? ` · จ่ายเมื่อ ${fmtDate(r.paid_date)}` : ""}
                    </div>
                    {r.warning_sent_count > 0 && (
                      <div className="text-xs text-yellow-500">
                        แจ้งเตือนแล้ว {r.warning_sent_count} ครั้ง
                      </div>
                    )}
                  </div>
                  <span
                    className={`rounded px-2 py-1 text-xs ${STATUS_COLOR[r.status]}`}
                  >
                    {STATUS_LABEL[r.status]}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <details className="mt-6 rounded border p-3 text-sm">
            <summary className="cursor-pointer font-semibold">
              สรุปยอดค้างชำระของสัญญานี้ (ข้อมูลดิบจาก API)
            </summary>
            {summary.isLoading && <p className="mt-2">กำลังโหลด...</p>}
            {summary.error && (
              <p className="mt-2 text-red-500">โหลดไม่ได้</p>
            )}
            {summary.data !== undefined && (
              <pre className="mt-2 overflow-x-auto text-xs">
                {JSON.stringify(summary.data, null, 2)}
              </pre>
            )}
          </details>
        </>
      )}

      <div className="mt-8 grid gap-3 rounded border p-4">
        <h2 className="font-semibold">ตรวจค้างชำระ (ทุกสัญญา)</h2>
        <p className="text-sm opacity-70">
          ระบบจะเปลี่ยนสถานะงวดที่เลยกำหนดเป็น "ค้างชำระ" ถ้าไม่ระบุวันที่
          จะตรวจตามวันนี้
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-48">
            <DatePicker
              label="ตรวจ ณ วันที่ (ไม่บังคับ)"
              value={asOf}
              onChange={setAsOf}
            />
          </div>
          {asOf && (
            <button
              className="pb-2 text-sm text-blue-500"
              onClick={() => setAsOf("")}
            >
              ล้าง
            </button>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={increment}
            onChange={(e) => setIncrement(e.target.checked)}
          />
          นับเป็นการแจ้งเตือน (เพิ่มจำนวนครั้งที่เตือนในงวดที่ค้าง)
        </label>
        <button
          className="rounded border border-gray-500 p-2 disabled:opacity-50"
          disabled={overdueMut.isPending}
          onClick={() => {
            if (
              !increment ||
              confirm("การตรวจนี้จะเพิ่มจำนวนครั้งที่แจ้งเตือนของทุกงวดที่ค้าง ต้องการทำต่อ?")
            )
              overdueMut.mutate();
          }}
        >
          {overdueMut.isPending ? "กำลังตรวจ..." : "ตรวจค้างชำระ"}
        </button>
        {overdueMut.isError && (
          <p className="whitespace-pre-line text-red-500">
            {overdueMut.error.message}
          </p>
        )}
      </div>
    </main>
  );
}