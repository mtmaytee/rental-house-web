"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  api,
  MaintenanceCategory,
  MaintenanceStatus,
  MaintenanceUpdate,
  ResponsibleParty,
} from "@/lib/api";
import { isUrl, useContractLookup } from "@/lib/lookups";

const CATEGORY_LABEL: Record<MaintenanceCategory, string> = {
  MINOR_REPAIR: "ซ่อมเล็กน้อย",
  MAJOR_REPAIR: "ซ่อมใหญ่",
  RENOVATION: "ปรับปรุง/ต่อเติม",
};
const PARTY_LABEL: Record<ResponsibleParty, string> = {
  LANDLORD: "เจ้าของบ้าน",
  TENANT: "ผู้เช่า",
};
const STATUS_LABEL: Record<MaintenanceStatus, string> = {
  OPEN: "รับเรื่อง",
  IN_PROGRESS: "กำลังดำเนินการ",
  APPROVED: "อนุมัติ",
  REJECTED: "ไม่อนุมัติ",
  COMPLETED: "เสร็จสิ้น",
};
const STATUS_COLOR: Record<MaintenanceStatus, string> = {
  OPEN: "bg-gray-500/20 text-gray-400",
  IN_PROGRESS: "bg-blue-500/20 text-blue-400",
  APPROVED: "bg-green-500/20 text-green-500",
  REJECTED: "bg-red-500/20 text-red-500",
  COMPLETED: "bg-purple-500/20 text-purple-400",
};

const input =
  "rounded border border-gray-500 bg-transparent p-2 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none";
const field = "grid gap-1 text-sm";

const emptyForm = {
  contract_id: "",
  category: "MINOR_REPAIR" as MaintenanceCategory,
  responsible_party: "LANDLORD" as ResponsibleParty,
  description: "",
  plan_document_url: "",
  written_approval: false,
};

export default function MaintenancePage() {
  const qc = useQueryClient();
  const { contracts, contractLabel } = useContractLookup();
  const [form, setForm] = useState(emptyForm);
  const [fContract, setFContract] = useState("");

  const requests = useQuery({
    queryKey: ["maintenance", fContract],
    queryFn: () => api.listMaintenance(fContract ? Number(fContract) : undefined),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["maintenance"] });

  const createMut = useMutation({
    mutationFn: api.createMaintenance,
    onSuccess: () => {
      refresh();
      setForm(emptyForm);
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: MaintenanceUpdate }) =>
      api.updateMaintenance(id, data),
    onSuccess: refresh,
  });

  const deleteMut = useMutation({
    mutationFn: api.deleteMaintenance,
    onSuccess: refresh,
  });

  const urlOk =
    !form.plan_document_url.trim() || isUrl(form.plan_document_url.trim());
  const canSubmit =
    form.contract_id &&
    form.description.trim() &&
    urlOk &&
    !createMut.isPending;

  const bigJob =
    form.category === "MAJOR_REPAIR" || form.category === "RENOVATION";

  const submit = () =>
    createMut.mutate({
      contract_id: Number(form.contract_id),
      category: form.category,
      responsible_party: form.responsible_party,
      description: form.description.trim(),
      plan_document_url: form.plan_document_url.trim() || null,
      written_approval: form.written_approval,
    });

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">งานซ่อมบำรุง</h1>

      <div className="mt-6 grid gap-3 rounded border p-4">
        <h2 className="font-semibold">แจ้งงานซ่อมใหม่</h2>

        <label className={field}>
          สัญญา
          <select
            className={input}
            value={form.contract_id}
            onChange={(e) => setForm({ ...form, contract_id: e.target.value })}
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
            ประเภทงาน
            <select
              className={input}
              value={form.category}
              onChange={(e) =>
                setForm({
                  ...form,
                  category: e.target.value as MaintenanceCategory,
                })
              }
            >
              {Object.entries(CATEGORY_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className={field}>
            ผู้รับผิดชอบค่าใช้จ่าย
            <select
              className={input}
              value={form.responsible_party}
              onChange={(e) =>
                setForm({
                  ...form,
                  responsible_party: e.target.value as ResponsibleParty,
                })
              }
            >
              {Object.entries(PARTY_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className={field}>
          รายละเอียดงาน
          <textarea
            className={input}
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>

        <label className={field}>
          ลิงก์แผนงาน/เอกสารประกอบ (ไม่บังคับ)
          <input
            className={input}
            placeholder="https://..."
            value={form.plan_document_url}
            onChange={(e) =>
              setForm({ ...form, plan_document_url: e.target.value })
            }
          />
        </label>
        {!urlOk && (
          <p className="text-sm text-yellow-500">
            ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://
          </p>
        )}

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.written_approval}
            onChange={(e) =>
              setForm({ ...form, written_approval: e.target.checked })
            }
          />
          มีหนังสืออนุมัติเป็นลายลักษณ์อักษรแล้ว
        </label>
        {bigJob && (
          <p className="text-sm text-yellow-500">
            งานซ่อมใหญ่หรือปรับปรุง ควรแนบแผนงานและมีการอนุมัติเป็นลายลักษณ์อักษร
          </p>
        )}

        <button
          className="rounded bg-blue-600 p-2 text-white disabled:opacity-50"
          disabled={!canSubmit}
          onClick={submit}
        >
          {createMut.isPending ? "กำลังบันทึก..." : "บันทึกงานซ่อม"}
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

        {requests.isLoading && <p className="mt-3">กำลังโหลด...</p>}
        {requests.error && (
          <p className="mt-3 text-red-500">โหลดข้อมูลไม่ได้</p>
        )}
        {requests.data?.length === 0 && (
          <p className="mt-3 text-sm opacity-70">ยังไม่มีงานซ่อม</p>
        )}
        {updateMut.isError && (
          <p className="mt-3 whitespace-pre-line text-red-500">
            {updateMut.error.message}
          </p>
        )}
        {deleteMut.isError && (
          <p className="mt-3 whitespace-pre-line text-red-500">
            {deleteMut.error.message}
          </p>
        )}

        <ul className="mt-3 grid gap-3">
          {requests.data?.map((r) => (
            <li key={r.request_id} className="rounded border p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium">
                    {CATEGORY_LABEL[r.category]} · ผู้รับผิดชอบ:{" "}
                    {PARTY_LABEL[r.responsible_party]}
                  </div>
                  <div className="text-sm opacity-70">
                    {contractLabel(r.contract_id)}
                  </div>
                  <div className="mt-1 whitespace-pre-line text-sm">
                    {r.description}
                  </div>
                  {r.plan_document_url && isUrl(r.plan_document_url) && (
                    <a
                      className="text-sm text-blue-500 underline"
                      href={r.plan_document_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      ดูแผนงาน
                    </a>
                  )}
                </div>
                <span
                  className={`whitespace-nowrap rounded px-2 py-1 text-xs ${STATUS_COLOR[r.status]}`}
                >
                  {STATUS_LABEL[r.status]}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
                <label className="flex items-center gap-2">
                  สถานะ:
                  <select
                    className="rounded border border-gray-500 p-1"
                    value={r.status}
                    onChange={(e) =>
                      updateMut.mutate({
                        id: r.request_id,
                        data: { status: e.target.value as MaintenanceStatus },
                      })
                    }
                  >
                    {Object.entries(STATUS_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={r.written_approval}
                    onChange={(e) =>
                      updateMut.mutate({
                        id: r.request_id,
                        data: { written_approval: e.target.checked },
                      })
                    }
                  />
                  มีหนังสืออนุมัติ
                </label>
                <button
                  className="ml-auto text-red-500"
                  onClick={() => {
                    if (confirm("ลบงานซ่อมนี้?"))
                      deleteMut.mutate(r.request_id);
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