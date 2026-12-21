import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DownloadButton } from "@/components/landing/Buttons";

afterEach(cleanup);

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
});
