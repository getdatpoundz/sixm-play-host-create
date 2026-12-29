import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DownloadButton } from "@/components/landing/Buttons";

const feature = vi.hoisted(() => ({ allowed: false, adminOnly: false }));
vi.mock("@/components/features/useFeatures", () => ({ useFeature: () => feature, useFeatures: () => ({}) }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: unknown }) => <a href={to}>{children as string}</a>,
}));

afterEach(() => {
  cleanup();
  feature.allowed = feature.adminOnly = false;
});

describe("Temporarily unavailable launcher downloads", () => {
  it.each(["primary", "inverse"] as const)("cannot start a download in the %s control", (tone) => {
    const { container } = render(<DownloadButton tone={tone} />);
    const button = screen.getByRole("button", { name: "Download soon" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(container.querySelector("a[href], [download]")).toBeNull();
  });

  it("keeps the compact phone control unavailable too", () => {
    const { container } = render(<DownloadButton size="sm" shortOnPhones />);
    expect(screen.getByRole("button", { name: "Download soon" })).toBeDisabled();
    expect(container.querySelector("a[href], [download]")).toBeNull();
  });

  it("takes admins to the private build, never to a public file", () => {
    feature.allowed = feature.adminOnly = true;
    render(<DownloadButton />);
    expect(screen.getByRole("link", { name: "Download (Admin)" })).toHaveAttribute("href", "/account");
  });
});
