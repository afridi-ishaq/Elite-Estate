
"use client";

import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

const COLORS = {
  Website: "#0F4C5C",
  "Facebook Ads": "#C89B3C",
  "Google Ads": "#8B9A9B",
  WhatsApp: "#52796F",
  Referral: "#B49A72",
  Manual: "#A8A29E",
};

function SourceTooltip({ active, payload }) {
  if (active && payload?.length) {
    const d = payload[0].payload;

    return (
      <div className="rounded-xl border border-[#E8E1D5] bg-white px-4 py-3 shadow-lg">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          {d.name}
        </p>

        <p className="text-sm font-semibold text-[#0F4C5C]">
          Leads:{" "}
          <span className="text-[#C89B3C] tabular-nums">
            {d.value}
          </span>
        </p>
      </div>
    );
  }

  return null;
}

export default function LeadSourceChart({ data = [] }) {
  if (!data.length || data.every((d) => d.value === 0)) {
    return (
      <div className="flex min-h-[180px] w-full items-center justify-center rounded-xl bg-[#FAF9F6] text-center">
        <div>
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#0F4C5C]/10">
            <span className="text-lg text-[#0F4C5C]">—</span>
          </div>

          <p className="text-sm font-semibold text-[#0F4C5C]">
            No lead activity yet
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Lead sources will appear here.
          </p>
        </div>
      </div>
    );
  }

  const height = Math.max(210, data.length * 48 + 35);

  return (
    <div className="w-full min-w-0">
      <div
        className="w-full rounded-xl bg-[#FAF9F6]/70 p-3 sm:p-4"
        style={{ height }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 8, right: 24, left: 0, bottom: 5 }}
          >
            <CartesianGrid
              strokeDasharray="3 5"
              horizontal={false}
              stroke="#E8E1D5"
            />

            <XAxis
              type="number"
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#94A3B8", fontSize: 11 }}
            />

            <YAxis
              type="category"
              dataKey="name"
              width={90}
              axisLine={false}
              tickLine={false}
              tick={{
                fill: "#475569",
                fontSize: 12,
                fontWeight: 500,
              }}
            />

            <Tooltip
              content={<SourceTooltip />}
              cursor={{ fill: "#F1EDE5", opacity: 0.6 }}
            />

            <Bar
              dataKey="value"
              radius={[0, 7, 7, 0]}
              maxBarSize={27}
              animationDuration={700}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={COLORS[entry.name] || "#0F4C5C"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
