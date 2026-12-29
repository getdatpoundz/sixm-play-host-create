import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ data: null as null | { samples: { at: string; reports: number; averagePlayers: number; peakPlayers: number; averageReserved: number; averageTick: number | null }[] } }));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: state.data, isPending: false, isError: false }) }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/components/features/AdminTag", () => ({ AdminTag: () => null }));
vi.mock("@/lib/servers.functions", () => ({ getMetrics: vi.fn() }));

import { AnalyticsPanel } from "@/components/dashboard/AnalyticsPanel";

afterEach(cleanup);
describe("statistics outcomes", () => {
  it("keeps statistics hidden without per-server activity permission", () => {
    state.data = null;
    render(<AnalyticsPanel serverId="synthetic" />);
    expect(screen.getByText("You do not have activity permission for this server.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
  it("shows an honest empty state instead of a fabricated graph", () => {
    state.data = { samples: [] };
    render(<AnalyticsPanel serverId="synthetic" />);
    expect(screen.getByText(/No verified reports have been collected/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
  it("shows real sampled totals, UTC time and missing tick values", () => {
    state.data = { samples: [{ at: "2026-12-26T05:00:00Z", reports: 2, averagePlayers: 6, peakPlayers: 8, averageReserved: 3, averageTick: null }] };
    render(<AnalyticsPanel serverId="synthetic" />);
    expect(screen.getByRole("table", { name: "Hourly server reports in UTC" })).toBeInTheDocument();
    expect(screen.getByText("2026-12-26 05:00")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: /^6$/ })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: /^8$/ })).toBeInTheDocument();
    expect(screen.getByText("Not reported")).toBeInTheDocument();
  });
});