"use client";

import React from "react";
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

export interface AnalitikChartPoint {
  indexLabel: string;
  tanggal: string;
  subtes: string;
  AkurasiPersen: number;
  SkorUTBK: number;
  kategoriSalah: string;
}

export default function AnalitikScoreChart({
  data,
}: {
  data: AnalitikChartPoint[];
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#d4be98" />
          <XAxis
            dataKey="indexLabel"
            tick={{ fontSize: 11, fill: "#6e4e37" }}
          />
          <YAxis
            yAxisId="left"
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: "#3A7D44" }}
            unit="%"
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            domain={[0, 1000]}
            tick={{ fontSize: 11, fill: "#D97724" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFDF9",
              border: "2px solid #3B2314",
              color: "#2D1B10",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="AkurasiPersen"
            name="Akurasi (%)"
            stroke="#3A7D44"
            strokeWidth={3}
            dot={{ r: 4, fill: "#3A7D44", stroke: "#3B2314" }}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="SkorUTBK"
            name="Estimasi Skor (/1000)"
            stroke="#D97724"
            strokeWidth={3}
            dot={{ r: 4, fill: "#E9A825", stroke: "#3B2314" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
