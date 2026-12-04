"use client";

import { useMemo } from "react";
import { useThaiAddress } from "@/lib/thai-address";

export type AddressValue = {
  province: string;
  district: string;
  subdistrict: string;
  postcode: string;
};

const sel =
  "rounded border border-gray-500 bg-transparent p-2 focus:border-blue-500 focus:outline-none disabled:opacity-50";

export default function AddressSelect({
  value,
  onChange,
}: {
  value: AddressValue;
  onChange: (patch: Partial<AddressValue>) => void;
}) {
  const { data, isLoading, isError } = useThaiAddress();

  const provinces = useMemo(
    () =>
      [...(data?.provinces ?? [])].sort((a, b) =>
        a.name_th.localeCompare(b.name_th, "th")
      ),
    [data]
  );

  const province = provinces.find((p) => p.name_th === value.province);
  const district = province?.districts.find(
    (d) => d.name_th === value.district
  );

  // กรุงเทพใช้คำว่า เขต/แขวง ส่วนจังหวัดอื่นใช้ อำเภอ/ตำบล
  const isBkk = province?.code === "10";

  if (isError) return <p className="text-red-500">โหลดข้อมูลที่อยู่ไม่ได้</p>;

  return (
    <div className="grid grid-cols-2 gap-3">
      <select
        className={sel}
        disabled={isLoading}
        value={value.province}
        onChange={(e) =>
          onChange({
            province: e.target.value,
            district: "",
            subdistrict: "",
            postcode: "",
          })
        }
      >
        <option value="">{isLoading ? "กำลังโหลด..." : "-- จังหวัด --"}</option>
        {provinces.map((p) => (
          <option key={p.code} value={p.name_th}>
            {p.name_th}
          </option>
        ))}
      </select>

      <select
        className={sel}
        disabled={!province}
        value={value.district}
        onChange={(e) =>
          onChange({ district: e.target.value, subdistrict: "", postcode: "" })
        }
      >
        <option value="">{isBkk ? "-- เขต --" : "-- อำเภอ --"}</option>
        {province?.districts.map((d) => (
          <option key={d.code} value={d.name_th}>
            {d.name_th}
          </option>
        ))}
      </select>

      <select
        className={sel}
        disabled={!district}
        value={value.subdistrict}
        onChange={(e) => {
          const sub = district?.subdistricts.find(
            (s) => s.name_th === e.target.value
          );
          const pc =
            sub?.postcodes.find((p) => p.is_primary) ?? sub?.postcodes[0];
          onChange({
            subdistrict: e.target.value,
            postcode: pc?.postcode ?? "",
          });
        }}
      >
        <option value="">{isBkk ? "-- แขวง --" : "-- ตำบล --"}</option>
        {district?.subdistricts.map((s) => (
          <option key={s.code} value={s.name_th}>
            {s.name_th}
          </option>
        ))}
      </select>

      <input
        className={sel}
        placeholder="รหัสไปรษณีย์"
        value={value.postcode}
        readOnly
      />
    </div>
  );
}