const BASE = process.env.NEXT_PUBLIC_API_URL;

/* ---------- Users ---------- */
export type User = {
  user_id: number;
  role: "LANDLORD" | "TENANT";
  full_name: string;
  age: number | null;
  id_card_no: string | null;
  phone: string | null;
  line_id: string | null;
  address_no: string | null;
  alley: string | null;
  road: string | null;
  subdistrict: string | null;
  district: string | null;
  province: string | null;
  created_at: string;
};

export type UserCreate = {
  role: "LANDLORD" | "TENANT";
  full_name: string;
  age?: number | null;
  phone?: string | null;
  line_id?: string | null;
};

/* ---------- Properties ---------- */
export type PropertyStatus = "AVAILABLE" | "RENTED" | "MAINTENANCE";

export type Property = {
  property_id: number;
  owner_id: number;
  house_no: string;
  alley: string | null;
  road: string | null;
  subdistrict: string | null;
  district: string | null;
  province: string | null;
  parking_slot: string | null;
  monthly_common_fee: string;
  status: PropertyStatus;
  created_at: string;
};

export type PropertyCreate = {
  owner_id: number;
  house_no: string;
  alley?: string | null;
  road?: string | null;
  subdistrict?: string | null;
  district?: string | null;
  province?: string | null;
  parking_slot?: string | null;
  monthly_common_fee?: string | number;
  status?: PropertyStatus;
};

/* ---------- Contracts ---------- */
export type ContractStatus = "ACTIVE" | "EXPIRED" | "TERMINATED";
export type DepositStatus = "HELD" | "REFUNDED" | "FORFEITED";

export type Witness = {
  witness_id: number;
  full_name: string;
  signature_order: 1 | 2;
};

export type Contract = {
  contract_id: number;
  property_id: number;
  landlord_id: number;
  tenant_id: number;
  signed_location: string | null;
  signed_date: string;
  actual_move_in_date: string;
  start_date: string;
  end_date: string;
  monthly_rent: string;
  deposit_amount: string;
  advance_months: number;
  payment_due_day: number;
  deposit_status: DepositStatus;
  termination_reason: string | null;
  status: ContractStatus;
  created_at: string;
  witnesses: Witness[];
};

export type ContractCreate = {
  property_id: number;
  landlord_id: number;
  tenant_id: number;
  signed_location?: string | null;
  signed_date: string;
  actual_move_in_date: string;
  start_date: string;
  end_date: string;
  monthly_rent: string;
  deposit_amount: string;
  advance_months: number;
  payment_due_day: number;
  witnesses: { full_name: string; signature_order: 1 | 2 }[];
};

export type ContractUpdate = {
  end_date?: string | null;
  payment_due_day?: number | null;
  deposit_status?: DepositStatus | null;
  termination_reason?: string | null;
  status?: ContractStatus | null;
};

/* ---------- Rent payments ---------- */
export type PaymentStatus =
  | "PENDING"
  | "PARTIAL"
  | "PAID"
  | "OVERDUE"
  | "FORFEITED";

export type RentPayment = {
  payment_id: number;
  contract_id: number;
  billing_month: string;
  payment_type: "ADVANCE_RENT" | "REGULAR_RENT";
  due_date: string;
  amount_due: string;
  amount_paid: string;
  paid_date: string | null;
  warning_sent_count: number;
  status: PaymentStatus;
  created_at: string;
};

export type RecordPayment = {
  amount: string | number;
  paid_date: string;
};

/* ---------- Utility bills ---------- */
export type UtilityType = "WATER" | "ELECTRICITY" | "PHONE";
export type VerificationStatus = "PENDING_VERIFY" | "VERIFIED" | "REJECTED";

export type UtilityBill = {
  bill_id: number;
  contract_id: number;
  billing_month: string;
  utility_type: UtilityType;
  amount: string | null;
  receipt_url: string | null;
  note: string | null;
  verification_status: VerificationStatus;
  submitted_at: string;
};

export type UtilityBillCreate = {
  contract_id: number;
  billing_month: string;
  utility_type: UtilityType;
  amount?: string | number | null;
  receipt_url?: string | null;
  note?: string | null;
};

export type UtilityBillFilters = {
  contract_id?: number;
  utility_type?: UtilityType;
  verification_status?: VerificationStatus;
};

/* ---------- Inspections ---------- */
export type InspectionType = "MOVE_IN" | "PERIODIC" | "MOVE_OUT";

export type Inspection = {
  inspection_id: number;
  contract_id: number;
  inspection_type: InspectionType;
  inspection_date: string;
  checklist_json: Record<string, unknown> | null;
  attachment_url: string | null;
  damage_cost: string;
  notes: string | null;
  created_at: string;
};

export type InspectionCreate = {
  contract_id: number;
  inspection_type: InspectionType;
  inspection_date: string;
  checklist_json?: Record<string, unknown> | null;
  attachment_url?: string | null;
  damage_cost?: string | number;
  notes?: string | null;
};

/* ---------- Maintenance ---------- */
export type MaintenanceCategory =
  | "MINOR_REPAIR"
  | "MAJOR_REPAIR"
  | "RENOVATION";
export type ResponsibleParty = "LANDLORD" | "TENANT";
export type MaintenanceStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "APPROVED"
  | "REJECTED"
  | "COMPLETED";

export type MaintenanceRequest = {
  request_id: number;
  contract_id: number;
  category: MaintenanceCategory;
  responsible_party: ResponsibleParty;
  description: string;
  plan_document_url: string | null;
  written_approval: boolean;
  status: MaintenanceStatus;
  created_at: string;
};

export type MaintenanceCreate = {
  contract_id: number;
  category: MaintenanceCategory;
  responsible_party: ResponsibleParty;
  description: string;
  plan_document_url?: string | null;
  written_approval?: boolean;
};

export type MaintenanceUpdate = {
  written_approval?: boolean | null;
  status?: MaintenanceStatus | null;
};

/* ---------- HTTP helper ---------- */
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let msg = `API error ${res.status}`;
    try {
      const body = await res.json();
      if (typeof body.detail === "string") {
        msg = body.detail;
      } else if (Array.isArray(body.detail)) {
        msg = body.detail
          .map(
            (d: { loc: (string | number)[]; msg: string }) =>
              `${d.loc.slice(1).join(".")}: ${d.msg}`
          )
          .join("\n");
      }
    } catch {
      // response ไม่ใช่ JSON ใช้ข้อความเดิม
    }
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

/* ---------- API ---------- */
export const api = {
  // users
  listUsers: (role?: string) =>
    request<User[]>(`/users${role ? `?role=${role}` : ""}`),
  createUser: (data: UserCreate) =>
    request<User>("/users", { method: "POST", body: JSON.stringify(data) }),
  deleteUser: (id: number) =>
    request<void>(`/users/${id}`, { method: "DELETE" }),

  // properties
  listProperties: () => request<Property[]>("/properties"),
  createProperty: (data: PropertyCreate) =>
    request<Property>("/properties", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateProperty: (id: number, data: Partial<PropertyCreate>) =>
    request<Property>(`/properties/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteProperty: (id: number) =>
    request<void>(`/properties/${id}`, { method: "DELETE" }),

  // contracts
  listContracts: () => request<Contract[]>("/contracts"),
  createContract: (data: ContractCreate) =>
    request<Contract>("/contracts", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateContract: (id: number, data: ContractUpdate) =>
    request<Contract>(`/contracts/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteContract: (id: number) =>
    request<void>(`/contracts/${id}`, { method: "DELETE" }),

  // rent payments
  listContractPayments: (contractId: number) =>
    request<RentPayment[]>(`/contracts/${contractId}/payments`),
  payRent: (contractId: number, data: RecordPayment) =>
    request<RentPayment[]>(`/contracts/${contractId}/payments/pay`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  checkOverdue: (asOfDate?: string, incrementWarning = false) => {
    const p = new URLSearchParams();
    if (asOfDate) p.set("as_of_date", asOfDate);
    if (incrementWarning) p.set("increment_warning", "true");
    const q = p.toString();
    return request<RentPayment[]>(
      `/payments/check-overdue${q ? `?${q}` : ""}`,
      { method: "POST" }
    );
  },
  overdueSummary: (contractId: number) =>
    request<unknown>(`/contracts/${contractId}/overdue-summary`),

  // utility bills
  listUtilityBills: (f: UtilityBillFilters = {}) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => {
      if (v !== undefined) p.set(k, String(v));
    });
    const q = p.toString();
    return request<UtilityBill[]>(`/utility-bills${q ? `?${q}` : ""}`);
  },
  createUtilityBill: (data: UtilityBillCreate) =>
    request<UtilityBill>("/utility-bills", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  verifyUtilityBill: (
    id: number,
    data: {
      verification_status: "VERIFIED" | "REJECTED";
      note?: string | null;
    }
  ) =>
    request<UtilityBill>(`/utility-bills/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteUtilityBill: (id: number) =>
    request<void>(`/utility-bills/${id}`, { method: "DELETE" }),

  // inspections
  listInspections: (contractId?: number) =>
    request<Inspection[]>(
      `/inspections${contractId ? `?contract_id=${contractId}` : ""}`
    ),
  createInspection: (data: InspectionCreate) =>
    request<Inspection>("/inspections", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteInspection: (id: number) =>
    request<void>(`/inspections/${id}`, { method: "DELETE" }),

  // maintenance
  listMaintenance: (contractId?: number) =>
    request<MaintenanceRequest[]>(
      `/maintenance${contractId ? `?contract_id=${contractId}` : ""}`
    ),
  createMaintenance: (data: MaintenanceCreate) =>
    request<MaintenanceRequest>("/maintenance", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateMaintenance: (id: number, data: MaintenanceUpdate) =>
    request<MaintenanceRequest>(`/maintenance/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteMaintenance: (id: number) =>
    request<void>(`/maintenance/${id}`, { method: "DELETE" }),
};