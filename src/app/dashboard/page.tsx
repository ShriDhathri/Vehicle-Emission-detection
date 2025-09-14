
"use client"

import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/dashboard/data-card";
import { EmissionChart } from "@/components/dashboard/emission-chart";
import { PucStatusCard } from "@/components/dashboard/puc-status-card";
import { Gauge, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { refreshDashboard } from "./actions";


type ThingSpeakFeed = {
  created_at: string;
  entry_id: number;
  field1: string | null;
  // ... other fields if they exist
};

type ThingSpeakResponse = {
  channel: any;
  feeds: ThingSpeakFeed[];
};

type EmissionData = {
  co2: number;
  status: "Safe" | "Unsafe";
  historicalData: any[];
};

async function fetchEmissionData(): Promise<EmissionData> {
  try {
    const response = await fetch('https://api.thingspeak.com/channels/971567/feeds.json?results=20', {
      next: { revalidate: 15 } // Revalidate every 15 seconds
    });

    if (!response.ok) {
      throw new Error(`ThingSpeak API request failed with status ${response.status}`);
    }

    const data: ThingSpeakResponse = await response.json();
    
    const latestFeed = data.feeds.length > 0 ? data.feeds[data.feeds.length - 1] : null;
    const co2 = latestFeed && latestFeed.field1 ? parseFloat(latestFeed.field1) : 0;
    
    const historicalData = data.feeds.map((feed) => ({
      name: `Entry ${feed.entry_id}`,
      co2: feed.field1 ? parseFloat(feed.field1) : 0,
    }));

    return {
      co2: co2,
      status: co2 > 450 ? "Unsafe" : "Safe",
      historicalData: historicalData,
    };
  } catch (error) {
    console.error("Failed to fetch emission data:", error);
    // Return some default/error state data
    return {
      co2: 0,
      status: "Unsafe",
      historicalData: [],
    };
  }
}

export default function DashboardPage() {
  const [data, setData] = useState<EmissionData | null>(null);
  const [lastPucDate, setLastPucDate] = useState<Date | null>(null);

  useEffect(() => {
    // Fetch emission data
    const fetchData = async () => {
      const emissionData = await fetchEmissionData();
      setData(emissionData);
    };
    
    fetchData(); // Initial fetch
    const interval = setInterval(fetchData, 15000); // Fetch every 15 seconds

    // Get PUC date from local storage
    const storedPucDate = localStorage.getItem("lastPucDate");
    if (storedPucDate) {
      setLastPucDate(new Date(storedPucDate));
    }
    
    // Listen for storage changes to update PUC date
    const handleStorageChange = () => {
        const storedPucDate = localStorage.getItem("lastPucDate");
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
        <form action={refreshDashboard}>
          <Button>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh Data
          </Button>
        </form>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <DataCard
          title="CO2 Levels"
          value={`${data.co2} ppm`}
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
