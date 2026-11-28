import { describe, it, expect } from "vitest";
import {
  extractFirstName,
  formatDashboardGreeting,
} from "@/lib/auth/greeting";

describe("Dashboard Welcome Greeting", () => {
  it("extracts the first name from multi-word full names", () => {
    expect(extractFirstName("Jordan Alexander Patel")).toBe("Jordan");
    expect(extractFirstName("  Shreyash  ")).toBe("Shreyash");
    expect(extractFirstName("")).toBe("");
    expect(extractFirstName(null)).toBe("");
  });

  it("greets first-time registered users with 'Welcome, {firstName}!'", () => {
    expect(formatDashboardGreeting("Jordan Patel", true)).toBe(
      "Welcome, Jordan!"
    );
    expect(formatDashboardGreeting("", true)).toBe("Welcome!");
  });

  it("greets returning users with 'Welcome back, {firstName}!'", () => {
    expect(formatDashboardGreeting("Jordan Patel", false)).toBe(
      "Welcome back, Jordan!"
    );
    expect(formatDashboardGreeting(null, false)).toBe("Welcome back!");
  });
});
