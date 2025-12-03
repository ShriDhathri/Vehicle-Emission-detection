'use server';

import { revalidatePath } from 'next/cache';
import { format } from 'date-fns';

type ThingSpeakFeed = {
  created_at: string;
  entry_id: number;
  field1: string | null;
};

type ThingSpeakResponse = {
  channel: any;
  feeds: ThingSpeakFeed[];
};

export type EmissionData = {
  co2: number;
  status: "Safe" | "Unsafe";
  historicalData: any[];
};

export async function fetchEmissionData(): Promise<EmissionData> {
  try {
    const channelId = '3028432';
    const apiKey = '2K8TIW6CJG01VFNR';
    const url = `https://api.thingspeak.com/channels/${channelId}/feeds.json?api_key=${apiKey}&results=20`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      next: { revalidate: 15 }
    });

    if (!response.ok) {
      throw new Error(`ThingSpeak API request failed with status ${response.status}`);
    }

    const data: ThingSpeakResponse = await response.json();
    
    if (!data.feeds || data.feeds.length === 0) {
      console.warn('No data received from ThingSpeak');
      return {
        co2: 0,
        status: "Safe",
        historicalData: [],
      };
    }

    const CONVERSION_FACTOR = 100;
    const latestFeed = data.feeds[data.feeds.length - 1];
    const co2 = latestFeed && latestFeed.field1 ? parseFloat(latestFeed.field1) * CONVERSION_FACTOR : 0;
    
    const historicalData = data.feeds.map((feed) => {
      const date = new Date(feed.created_at);
      return {
        name: format(date, 'HH:mm:ss'),
        co2: feed.field1 ? parseFloat(feed.field1) * CONVERSION_FACTOR : 0,
      }
    });

    return {
      co2: co2,
      status: co2 > 450 ? "Unsafe" : "Safe",
      historicalData: historicalData,
    };
  } catch (error) {
    console.error("Failed to fetch emission data:", error);
    return {
      co2: 0,
      status: "Unsafe",
      historicalData: [],
    };
  }
}

export async function refreshDashboard() {
  revalidatePath('/dashboard');
}

export async function writeChannelFeed(field1: number): Promise<boolean> {
  try {
    const apiKey = 'PF0MWIDVMZM7FFOZ';
    const url = `https://api.thingspeak.com/update?api_key=${apiKey}&field1=${field1}`;
    
    const response = await fetch(url, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`Failed to write channel feed with status ${response.status}`);
    }

    return true;
  } catch (error) {
    console.error("Failed to write channel feed:", error);
    return false;
  }
}
