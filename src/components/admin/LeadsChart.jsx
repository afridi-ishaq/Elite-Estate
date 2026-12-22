
"use client";

import {  useState, useMemo, useTransition } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Sparkles,
  Loader2,
} from "lucide-react";
import { getLeadsOverTime } from "@/lib/dashboard-service";

const ModernTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="rounded-xl border border-[#E8E1D5] bg-white px-4 py-3 shadow-lg">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          {label}
        </p>

        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#C89B3C]" />

          <span className="text-xs font-medium text-slate-500">
            New Leads:
          </span>

          <span className="text-base font-bold tracking-tight text-[#0F4C5C]">
            {payload[0].value.toLocaleString()}
          </span>
        </div>
      </div>
    );
  }

  return null;
};

const ActiveGlowDot = (props) => {
  const { cx, cy } = props;

  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={9}
        fill="#C89B3C"
        fillOpacity={0.2}
      />
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill="#FFFFFF"
        stroke="#C89B3C"
        strokeWidth={2.5}
      />
    </g>
  );
};

export default function LeadsChart({ initialData = [] }) {
  const [data, setData] = useState(initialData);
  const [timeRange, setTimeRange] = useState("3M");
  const [isPending, startTransition] = useTransition();


  const handleTimeRangeChange = (range) => {
    if (range === timeRange || isPending) return;

    setTimeRange(range);

    startTransition(async () => {
      const updatedData = await getLeadsOverTime(range);
      setData(updatedData);
    });
  };

  const totalLeads = useMemo(
    () => data.reduce((acc, curr) => acc + (curr.leads || 0), 0),
    [data]
  );

  const percentageChange = useMemo(() => {
    if (data.length < 2) return 0;

    const half = Math.floor(data.length / 2);

    const sum1 = data
      .slice(0, half)
      .reduce((a, b) => a + (b.leads || 0), 0);

    const sum2 = data
      .slice(half)
      .reduce((a, b) => a + (b.leads || 0), 0);

    if (sum1 === 0) return 100;

    return (((sum2 - sum1) / sum1) * 100).toFixed(1);
  }, [data]);

  const isPositive = percentageChange >= 0;


  return (
    <div className="w-full min-w-0 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E1D5] pb-4">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-2xl font-semibold tracking-tight text-[#0F4C5C] sm:text-3xl">
            {totalLeads.toLocaleString()}
          </span>

          <div
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
              isPositive
                ? "border-[#52796F]/25 bg-[#52796F]/10 text-[#52796F]"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {isPositive ? (
              <TrendingUp className="h-3.5 w-3.5" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5" />
            )}

            <span>
              {isPositive ? `+${percentageChange}%` : `${percentageChange}%`}
            </span>
          </div>
        </div>

        {/* Time filters */}
        <div className="flex items-center gap-1 rounded-xl border border-[#E8E1D5] bg-[#F5F2EC] p-1">
          {["7D", "30D", "3M", "1Y"].map((period) => (
            <button
              key={period}
              type="button"
              disabled={isPending}
              onClick={() => handleTimeRangeChange(period)}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                timeRange === period
                  ? "bg-[#0F4C5C] text-white shadow-sm"
                  : "text-slate-500 hover:bg-white hover:text-[#0F4C5C]"
              }`}
            >
              {isPending && timeRange === period && (
                <Loader2 className="h-3 w-3 animate-spin" />
              )}

              {period}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div
        className={`h-[220px] w-full min-w-0 transition-opacity duration-300 sm:h-[260px] ${
          isPending ? "opacity-40" : "opacity-100"
        }`}
      >
        {data.length === 0 ? (
          <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#D9C7A7] bg-[#FAF9F6] p-6 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#C89B3C]/10">
              <Sparkles className="h-5 w-5 text-[#C89B3C]" />
            </div>

            <p className="text-sm font-semibold text-[#0F4C5C]">
              No data for this timeframe
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Lead activity will appear here.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 15, right: 8, left: -25, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="eliteLeadsGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#C89B3C"
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="60%"
                    stopColor="#C89B3C"
                    stopOpacity={0.07}
                  />
                  <stop
                    offset="100%"
                    stopColor="#C89B3C"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 5"
                vertical={false}
                stroke="#E8E1D5"
              />

              <XAxis
                dataKey="month"
                stroke="#94A3B8"
                fontSize={11}
                fontWeight={500}
                tickLine={false}
                axisLine={false}
                dy={10}
                minTickGap={16}
                interval="preserveStartEnd"
              />

              <YAxis
                stroke="#94A3B8"
                fontSize={11}
                fontWeight={500}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />

              <Tooltip
                content={<ModernTooltip />}
                cursor={{
                  stroke: "#C89B3C",
                  strokeWidth: 1,
                  strokeDasharray: "4 4",
                }}
              />

              <Area
                type="monotone"
                dataKey="leads"
                stroke="#0F4C5C"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#eliteLeadsGradient)"
                activeDot={<ActiveGlowDot />}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
