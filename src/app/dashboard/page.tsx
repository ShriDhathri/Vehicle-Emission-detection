"use client";

import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/dashboard/data-card";
import { EmissionChart } from "@/components/dashboard/emission-chart";
import { Skeleton } from "@/components/ui/skeleton";
import { Gauge, RefreshCw, Thermometer, Wind } from "lucide-react";
import { useState, useEffect } from "react";

type EmissionData = {
  co2: number;
  temperature: number;
  gas: number;
  status: "Safe" | "Unsafe";
  historicalData: any[];
};

const generateMockData = (): EmissionData => {
    const co2 = Math.floor(Math.random() * 200) + 300; // 300-500 ppm
    return {
        co2: co2,
        temperature: Math.floor(Math.random() * 20) + 60, // 60-80 °C
        gas: Math.floor(Math.random() * 50) + 10, // 10-60 ppm
        status: co2 > 450 ? "Unsafe" : "Safe",
        historicalData: Array.from({ length: 12 }, (_, i) => ({
            month: new Date(0, i).toLocaleString('default', { month: 'short' }),
            co2: Math.floor(Math.random() * 150) + 320,
        })),
    };
};


export default function DashboardPage() {
  const [data, setData] = useState<EmissionData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setData(generateMockData());
      setLoading(false);
    }, 1000);
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Dashboard
        </h1>
        <Button onClick={fetchData} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {loading || !data ? (
          <>
            <Skeleton className="h-[126px]" />
            <Skeleton className="h-[126px]" />
            <Skeleton className="h-[126px]" />
            <Skeleton className="h-[126px]" />
          </>
        ) : (
          <>
            <DataCard
              title="CO2 Levels"
              value={`${data.co2} ppm`}
              icon={<Gauge className="h-6 w-6 text-muted-foreground" />}
            />
            <DataCard
              title="Temperature"
              value={`${data.temperature} °C`}
              icon={<Thermometer className="h-6 w-6 text-muted-foreground" />}
            />
            <DataCard
              title="Gas Levels"
              value={`${data.gas} ppm`}
              icon={<Wind className="h-6 w-6 text-muted-foreground" />}
            />
             <DataCard
              title="Emission Status"
              value={data.status}
              valueClassName={data.status === 'Safe' ? 'text-green-400' : 'text-red-500'}
            />
          </>
        )}
      </div>

      <div className="grid gap-4">
        {loading || !data ? (
            <Skeleton className="h-[350px]" />
        ) : (
            <EmissionChart data={data.historicalData} />
        )}
      </div>
    </div>
  );
}
