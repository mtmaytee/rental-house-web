import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

// ลิงก์ที่แสดงเป็นปุ่มคลิกได้ ต้องขึ้นต้น http(s) เท่านั้น
export const isUrl = (s: string) => /^https?:\/\//i.test(s);

// ดึงสัญญา + ทรัพย์สิน + ผู้ใช้ แล้วสร้างข้อความอ่านง่าย เช่น "#3 · บ้านเลขที่ 12 · สมชาย"
export function useContractLookup() {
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

  const contractLabel = (cid: number) => {
    const c = contracts.data?.find((x) => x.contract_id === cid);
    if (!c) return `#${cid}`;
    const house =
      properties.data?.find((p) => p.property_id === c.property_id)?.house_no ??
      `#${c.property_id}`;
    const tenant =
      users.data?.find((u) => u.user_id === c.tenant_id)?.full_name ??
      `#${c.tenant_id}`;
    return `#${cid} · บ้านเลขที่ ${house} · ${tenant}`;
  };

  return { contracts: contracts.data ?? [], contractLabel };
}