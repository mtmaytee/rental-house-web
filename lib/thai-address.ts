import { useQuery } from "@tanstack/react-query";

export type Postcode = {
  postcode: string;
  is_primary: boolean;
  scope: string | null;
};
export type Subdistrict = {
  code: string;
  name_th: string;
  postcodes: Postcode[];
};
export type District = {
  code: string;
  name_th: string;
  subdistricts: Subdistrict[];
};
export type Province = {
  code: string;
  name_th: string;
  districts: District[];
};
export type ThaiAddressData = { provinces: Province[] };

export function useThaiAddress() {
  return useQuery({
    queryKey: ["thai-address"],
    queryFn: async () => {
      const res = await fetch("/thai-address.json");
      if (!res.ok) throw new Error("โหลดข้อมูลที่อยู่ไม่ได้");
      return (await res.json()) as ThaiAddressData;
    },
    staleTime: Infinity, // ข้อมูลไม่เปลี่ยน โหลดครั้งเดียวพอ
  });
}