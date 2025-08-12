
"use client"

import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/dashboard/data-card";
import { EmissionChart } from "@/components/dashboard/emission-chart";
import { Gauge, RefreshCw } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { shouldSendAlert } from "@/ai/flows/emission-alert";
import { Toaster, toast } from "sonner";
import { refreshDashboard } from "./actions";


type ThingSpeakFeed = {
  created_at: string;
  entry_id: number;
  field1: string | null;
  field2: string | null;
  field3: string | null;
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
  const alertSent = useRef(false);

  useEffect(() => {
    const fetchDataAndCheckAlert = async () => {
      const emissionData = await fetchEmissionData();
      setData(emissionData);

      // Condition to send alert: CO2 is unsafe and no alert has been sent for the current high-level event.
      if (emissionData.status === "Unsafe" && !alertSent.current) {
        if (emissionData.historicalData.length > 1) {
          try {
            const alertResult = await shouldSendAlert({
              co2Level: emissionData.co2,
              temperature: 0, // Not used, but required by schema
              gasLevel: 0,    // Not used, but required by schema
              historicalData: JSON.stringify(emissionData.historicalData),
              threshold: 450,
              phoneNumber: "+15551234567" // Placeholder phone number
            });

            if (alertResult.shouldSendAlert) {
              toast.error("High CO2 Levels Detected!", {
                description: alertResult.reason,
                duration: 10000,
              });
              alertSent.current = true; // Mark that an alert has been sent
            }
          } catch (error) {
              console.error("AI Alert check failed:", error);
          }
        }
      } else if (emissionData.status === "Safe") {
        // Reset the alert flag when CO2 levels are safe again
        alertSent.current = false;
      }
    };
    
    fetchDataAndCheckAlert(); // Initial fetch
    const interval = setInterval(fetchDataAndCheckAlert, 15000); // Fetch every 15 seconds

    return () => clearInterval(interval); // Cleanup on component unmount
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
       <Toaster richColors position="top-right" />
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

      <div className="grid gap-4 md:grid-cols-2">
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
      </div>

      <div className="grid gap-4">
        <EmissionChart data={data.historicalData} />
      </div>
    </div>
  );
}
