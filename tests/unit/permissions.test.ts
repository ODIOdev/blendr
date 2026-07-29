import { describe, expect, it } from "vitest";
import {
  permissionsForRole,
  roleHasPermission,
} from "@/lib/auth/permission-matrix";

describe("studio permissions", () => {
  it("gives owners full management permissions", () => {
    expect(roleHasPermission("owner", "manage_payments")).toBe(true);
    expect(roleHasPermission("owner", "manage_staff")).toBe(true);
  });

  it("limits staff permissions", () => {
    expect(roleHasPermission("staff", "manage_payments")).toBe(false);
    expect(roleHasPermission("staff", "view_clients")).toBe(true);
  });

  it("lists receptionist capabilities", () => {
    expect(permissionsForRole("receptionist")).toContain("manage_appointments");
    expect(permissionsForRole("receptionist")).not.toContain("manage_payments");
  });
});
