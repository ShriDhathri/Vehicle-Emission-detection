
import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/dashboard/data-card";
import { EmissionChart } from "@/components/dashboard/emission-chart";
import { Gauge, RefreshCw, Thermometer, Wind } from "lucide-react";
import { revalidatePath } from "next/cache";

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
    
    // The API returns feeds in ascending order of creation. The last one is the latest.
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

export default async function DashboardPage() {
  const data = await fetchEmissionData();
  
  async function handleRefresh() {
    'use server';
    revalidatePath('/dashboard');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Dashboard
        </h1>
        <form action={handleRefresh}>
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
