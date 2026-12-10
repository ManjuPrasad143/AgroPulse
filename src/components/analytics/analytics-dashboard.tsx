"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { api } from "~/trpc/react";

const crops = [
  "Tomato",
  "Onion",
  "Potato",
  "Rice",
  "Wheat",
  "Maize",
  "Tur Dal",
  "Groundnut",
  "Cotton",
  "Sugarcane",
];
const categories = [
  "GRAINS",
  "VEGETABLES",
  "FRUITS",
  "PULSES",
  "OILSEEDS",
  "SPICES",
  "OTHER",
] as const;
const seasons = ["Kharif", "Rabi", "Zaid"] as const;

function isOption<T extends readonly string[]>(
  options: T,
  value: string,
): value is T[number] {
  return options.some((option) => option === value);
}

export function AnalyticsDashboard() {
  const [crop, setCrop] = useState("Tomato");
  const [state, setState] = useState("ALL");
  const [season, setSeason] = useState<"ALL" | (typeof seasons)[number]>("ALL");
  const [category, setCategory] = useState<"ALL" | (typeof categories)[number]>(
    "ALL",
  );
  const utils = api.useUtils();
  const { data: states = [] } = api.location.getStates.useQuery();
  const trend = api.analytics.movingAverage.useQuery({ crop });
  const rollup = api.analytics.rollupByLocation.useQuery({ crop });
  const summary = api.analytics.monthlySummary.useQuery({
    state: state === "ALL" ? undefined : state,
    season: season === "ALL" ? undefined : season,
    category: category === "ALL" ? undefined : category,
  });
  const alerts = api.analytics.recentAlerts.useQuery();
  const refresh = api.analytics.refreshSummary.useMutation({
    onSuccess: async () => {
      await utils.analytics.monthlySummary.invalidate();
    },
  });

  const queryError =
    trend.error ?? rollup.error ?? summary.error ?? alerts.error;

  return (
    <main className="space-y-6 p-4 lg:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Agricultural analytics</h1>
          <p className="text-muted-foreground">
            Warehouse insights from market sales data.
          </p>
        </div>
        <Button onClick={() => refresh.mutate()} disabled={refresh.isPending}>
          {refresh.isPending ? "Refreshing…" : "Refresh summary"}
        </Button>
      </header>

      {queryError && (
        <p
          role="alert"
          className="border-destructive text-destructive rounded-md border p-3 text-sm"
        >
          Analytics could not be loaded: {queryError.message}
        </p>
      )}
      {refresh.error && (
        <p
          role="alert"
          className="border-destructive text-destructive rounded-md border p-3 text-sm"
        >
          Summary refresh failed: {refresh.error.message}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Analytics filters</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={crop} onValueChange={setCrop}>
            <SelectTrigger aria-label="Crop">
              <SelectValue placeholder="Crop" />
            </SelectTrigger>
            <SelectContent>
              {crops.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={state} onValueChange={setState}>
            <SelectTrigger aria-label="State">
              <SelectValue placeholder="State" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All states</SelectItem>
              {states.map((item) => (
                <SelectItem key={item.id} value={item.name}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={season}
            onValueChange={(value) =>
              setSeason(isOption(seasons, value) ? value : "ALL")
            }
          >
            <SelectTrigger aria-label="Season">
              <SelectValue placeholder="Season" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All seasons</SelectItem>
              {seasons.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={category}
            onValueChange={(value) =>
              setCategory(isOption(categories, value) ? value : "ALL")
            }
          >
            <SelectTrigger aria-label="Crop category">
              <SelectValue placeholder="Crop category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All categories</SelectItem>
              {categories.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{crop} price trend and 7-day moving average</CardTitle>
        </CardHeader>
        <CardContent>
          {trend.isLoading ? (
            <p>Loading price history…</p>
          ) : (
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={trend.data ?? []}
                  margin={{ top: 8, right: 20, bottom: 8, left: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="sale_date" minTickGap={35} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="daily_avg_price"
                    name="Daily average"
                    stroke="#16a34a"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="moving_avg_7_day"
                    name="7-day moving average"
                    stroke="#2563eb"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Location roll-up for {crop}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-2">State</th>
                  <th className="py-2">District</th>
                  <th className="py-2">Avg. price</th>
                  <th className="py-2">Arrival (qtl)</th>
                </tr>
              </thead>
              <tbody>
                {(rollup.data ?? []).map((row, index) => (
                  <tr
                    key={`${row.state}-${row.district}-${index}`}
                    className="border-b last:border-0"
                  >
                    <td className="py-2">{row.state}</td>
                    <td
                      className={`py-2 ${row.district !== "All districts" && row.district !== "All states" ? "text-muted-foreground pl-6" : "font-medium"}`}
                    >
                      {row.district}
                    </td>
                    <td className="py-2">₹{row.avg_modal_price.toFixed(2)}</td>
                    <td className="py-2">{row.total_arrival_qtl.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rollup.data?.length === 0 && (
              <p className="text-muted-foreground py-4">
                No warehouse sales found.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent price alerts</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-2">Date</th>
                  <th className="py-2">Crop / market</th>
                  <th className="py-2">Price</th>
                  <th className="py-2">30-day avg.</th>
                </tr>
              </thead>
              <tbody>
                {(alerts.data ?? []).map((alert) => (
                  <tr key={alert.alert_id} className="border-b last:border-0">
                    <td className="py-2">{alert.sale_date}</td>
                    <td className="py-2">
                      {alert.crop_name}
                      <br />
                      <span className="text-muted-foreground">
                        {alert.market_name}
                      </span>
                    </td>
                    <td className="py-2">₹{alert.modal_price.toFixed(2)}</td>
                    <td className="py-2">₹{alert.average_30_day.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {alerts.data?.length === 0 && (
              <p className="text-muted-foreground py-4">No price alerts yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Monthly crop summary</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="py-2">Period</th>
                <th className="py-2">State</th>
                <th className="py-2">Crop</th>
                <th className="py-2">Avg. price</th>
                <th className="py-2">Arrival (qtl)</th>
                <th className="py-2">Records</th>
              </tr>
            </thead>
            <tbody>
              {(summary.data ?? []).map((row, index) => (
                <tr
                  key={`${row.year}-${row.month_no}-${row.state_name}-${row.crop_name}-${index}`}
                  className="border-b last:border-0"
                >
                  <td className="py-2">
                    {row.year}-{String(row.month_no).padStart(2, "0")} ·{" "}
                    {row.season}
                  </td>
                  <td className="py-2">{row.state_name}</td>
                  <td className="py-2">{row.crop_name}</td>
                  <td className="py-2">₹{row.avg_modal_price.toFixed(2)}</td>
                  <td className="py-2">{row.total_arrival_qtl.toFixed(1)}</td>
                  <td className="py-2">{row.num_records}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {summary.data?.length === 0 && (
            <p className="text-muted-foreground py-4">
              No summary rows match these filters.
            </p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
