
"use client"

import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/dashboard/data-card";
import { EmissionChart } from "@/components/dashboard/emission-chart";
import { PucStatusCard } from "@/components/dashboard/puc-status-card";
import { Gauge, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { refreshDashboard, fetchEmissionData, type EmissionData } from "./actions";

export default function DashboardPage() {
  const [data, setData] = useState<EmissionData | null>(null);
  const [lastPucDate, setLastPucDate] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const emissionData = await fetchEmissionData();
      setData(emissionData);
      await refreshDashboard();
    } catch (error) {
      console.error("Error refreshing data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const emissionData = await fetchEmissionData();
        setData(emissionData);
      } catch (error) {
        console.error("Error loading emission data:", error);
        setData({
          co2: 0,
          status: "Unsafe",
          historicalData: [],
        });
      }
    };
    
    loadData();
    const interval = setInterval(loadData, 15000);

    const mockUserId = 'mock_user_123';
    const storedPucDate = localStorage.getItem(`lastPucDate_${mockUserId}`);
    if (storedPucDate) {
      setLastPucDate(new Date(storedPucDate));
    }
    
    const handleStorageChange = () => {
        const storedPucDate = localStorage.getItem(`lastPucDate_${mockUserId}`);
        if (storedPucDate) {
            setLastPucDate(new Date(storedPucDate));
        }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
        clearInterval(interval);
        window.removeEventListener('storage', handleStorageChange);
    };
  }, []);
  
  if (!data) {
    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <h1 className="text-3xl font-bold tracking-tight font-headline">
                Dashboard
                </h1>
            </div>
            <div className="text-center p-8 text-muted-foreground">Loading dashboard data...</div>
        </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Dashboard
        </h1>
        <Button onClick={handleRefresh} disabled={isLoading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading ? 'Refreshing...' : 'Refresh Data'}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <DataCard
          title="CO Levels"
          value={`${data.co2.toFixed(2)} ppm`}
          icon={<Gauge className="h-6 w-6 text-muted-foreground" />}
        />
        <DataCard
          title="Emission Status"
          value={data.status}
          valueClassName={data.status === 'Safe' ? 'text-green-400' : 'text-red-500'}
        />
        <PucStatusCard lastTestDate={lastPucDate} />
      </div>

      <div className="grid gap-4">
        <EmissionChart data={data.historicalData} />
      </div>
    </div>
  );
}
