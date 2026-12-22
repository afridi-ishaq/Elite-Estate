
"use client";

import React, { useMemo, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Sector,
} from "recharts";

const STATUS_STYLE = {
  NEW: { label: "New", color: "#0F4C5C" },
  CONTACTED: { label: "Contacted", color: "#8B9A9B" },
  INTERESTED: { label: "Interested", color: "#52796F" },
  VISIT_SCHEDULED: { label: "Visit Scheduled", color: "#C89B3C" },
  CLOSED: { label: "Closed", color: "#B49A72" },
};

const FALLBACK_COLORS = [
  "#0F4C5C",
  "#8B9A9B",
  "#52796F",
  "#C89B3C",
  "#B49A72",
  "#A8A29E",
];

function GaugeTooltip({ active, payload }) {
  if (active && payload?.length) {
    const d = payload[0].payload;

    return (
      <div className="rounded-xl border border-[#E8E1D5] bg-white px-4 py-3 shadow-lg">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          {d.label}
        </p>

        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: d.color }}
          />

          <p className="text-sm font-semibold text-[#0F4C5C]">
            Leads:{" "}
            <span className="text-[#C89B3C] tabular-nums">
              {d.value}
            </span>
          </p>
        </div>
      </div>
    );
  }

  return null;
}

const renderActiveShape = (props) => {
  const {
    cx,
    cy,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    fill,
  } = props;

  return (
    <Sector
      cx={cx}
      cy={cy}
      innerRadius={innerRadius - 3}
      outerRadius={outerRadius + 5}
      startAngle={startAngle}
      endAngle={endAngle}
      fill={fill}
    />
  );
};

export default function LeadStatusChart({ data = [] }) {
  const [activeIndex, setActiveIndex] = useState(null);

  const items = useMemo(
    () =>
      data.map((d, i) => ({
        ...d,
        label: STATUS_STYLE[d.name]?.label || d.name,
        color:
          d.color ||
          STATUS_STYLE[d.name]?.color ||
          FALLBACK_COLORS[i % FALLBACK_COLORS.length],
      })),
    [data]
  );

  const total = useMemo(
    () => items.reduce((a, c) => a + (c.value || 0), 0),
    [items]
  );

  if (!items.length || total === 0) {
    return (
      <div className="flex min-h-[200px] w-full items-center justify-center rounded-xl bg-[#FAF9F6] text-center">
        <div>
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#0F4C5C]/10">
            <span className="text-lg text-[#0F4C5C]">—</span>
          </div>

          <p className="text-sm font-semibold text-[#0F4C5C]">
            No lead activity yet
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Lead statuses will appear here.
          </p>
        </div>
      </div>
    );
  }

  const active = activeIndex !== null ? items[activeIndex] : null;

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div className="relative h-[220px] w-full sm:h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              activeShape={renderActiveShape}
              data={items}
              cx="50%"
              cy="78%"
              startAngle={180}
              endAngle={0}
              innerRadius="68%"
              outerRadius="95%"
              paddingAngle={3}
              dataKey="value"
              onMouseEnter={(_, index) => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
            >
              {items.map((entry, index) => (
                <Cell
                  key={entry.name || index}
                  fill={entry.color}
                  className="cursor-pointer outline-none"
                />
              ))}
            </Pie>

            <Tooltip content={<GaugeTooltip />} cursor={false} />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-x-0 bottom-[20%] flex flex-col items-center text-center">
          <span className="text-2xl font-semibold tracking-tight text-[#0F4C5C] sm:text-3xl">
            {active ? active.value : total}
          </span>

          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            {active ? active.label : "Total Leads"}
          </span>

          {active && (
            <span
              className="mt-1 text-[10px] font-semibold"
              style={{ color: active.color }}
            >
              {((active.value / total) * 100).toFixed(1)}% share
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-[#E8E1D5] pt-4 sm:grid-cols-3">
        {items.map((item, index) => (
          <button
            key={item.name}
            type="button"
            onClick={() =>
              setActiveIndex(activeIndex === index ? null : index)
            }
            onMouseEnter={() => setActiveIndex(index)}
            onMouseLeave={() => setActiveIndex(null)}
            className={`flex items-center justify-between rounded-xl border p-2.5 text-left text-xs transition-all duration-200 ${
              activeIndex === index
                ? "border-[#C89B3C]/50 bg-[#FAF9F6] shadow-sm"
                : "border-[#E8E1D5] bg-white hover:border-[#C89B3C]/40 hover:bg-[#FAF9F6]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />

              <span className="truncate font-medium text-slate-600">
                {item.label}
              </span>
            </span>

            <span className="ml-2 shrink-0 font-semibold tabular-nums text-[#0F4C5C]">
              {item.value}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
