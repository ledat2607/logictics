export interface AdminNavItem {
  label: string;
  href: string;
  iconName:
    | "dashboard"
    | "orders"
    | "drivers"
    | "warehouse"
    | "customers"
    | "cod"
    | "users"
    | "settings";
  badge?: string;
}

export interface AdminNavGroup {
  groupTitle: string;
  items: AdminNavItem[];
}

export const ADMIN_CRM_NAV: AdminNavGroup[] = [
  {
    groupTitle: "Tổng quan",
    items: [
      {
        label: "Bảng điều khiển",
        href: "/admin",
        iconName: "dashboard",
      },
    ],
  },
  {
    groupTitle: "Vận hành Logistics",
    items: [
      {
        label: "Đơn vận chuyển",
        href: "/admin/admin-order",
        iconName: "orders",
      },
      {
        label: "Điều phối tài xế",
        href: "/admin/drivers",
        iconName: "drivers",
      },
      {
        label: "Kho bãi & Trung chuyển",
        href: "/admin/warehouse",
        iconName: "warehouse",
      },
    ],
  },
  {
    groupTitle: "Khách hàng & COD",
    items: [
      {
        label: "Khách hàng",
        href: "/admin/customers",
        iconName: "customers",
      },
      {
        label: "Đối soát COD",
        href: "/admin/cod-reconciliation",
        iconName: "cod",
      },
    ],
  },
  {
    groupTitle: "Hệ thống",
    items: [
      {
        label: "Nhân sự & Phân quyền",
        href: "/admin/users",
        iconName: "users",
      },
      {
        label: "Cấu hình hệ thống",
        href: "/admin/settings",
        iconName: "settings",
      },
    ],
  },
];
