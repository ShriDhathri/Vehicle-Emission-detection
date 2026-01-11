
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState, useEffect } from "react";
import { shouldSendAlert, type ShouldSendAlertOutput } from "@/ai/flows/emission-alert";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, CheckCircle, Loader2, Phone, FileQuestion, BarChart } from "lucide-react";

type ThingSpeakFeed = {
  created_at: string;
  entry_id: number;
  field1: string | null; // CO2
  field2: string | null; // Temperature
  field3: string | null; // Gas
};

type ThingSpeakResponse = {
  channel: any;
  feeds: ThingSpeakFeed[];
};

const formSchema = z.object({
  co2Level: z.coerce.number().min(0, "CO2 level cannot be negative."),
  temperature: z.coerce.number(),
  gasLevel: z.coerce.number().min(0, "Gas level cannot be negative."),
  threshold: z.coerce.number().min(0, "Threshold cannot be negative."),
  phoneNumber: z.string().optional(),
});

export function EmissionAlertForm() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ShouldSendAlertOutput | null>(null);
  const [historicalData, setHistoricalData] = useState<any[]>([]);
  const [fetchingData, setFetchingData] = useState(true);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      co2Level: 20,
      temperature: 25,
      gasLevel: 10,
      threshold: 200,
      phoneNumber: "",
    },
  });

  useEffect(() => {
    async function fetchInitialData() {
      setFetchingData(true);
      try {
        const response = await fetch('https://api.thingspeak.com/channels/971567/feeds.json?results=20', {
          next: { revalidate: 15 }
        });
        if (!response.ok) {
          throw new Error(`ThingSpeak API request failed with status ${response.status}`);
        }
        const data: ThingSpeakResponse = await response.json();
        
        const CO2_CONVERSION_FACTOR = 100;

        // Set historical data for analysis
        const formattedHistorical = data.feeds.map((feed) => ({
          co2: feed.field1 ? parseFloat(feed.field1) * CO2_CONVERSION_FACTOR : 0,
        }));
        setHistoricalData(formattedHistorical);

        // Set latest data for the form fields
        const latestFeed = data.feeds.length > 0 ? data.feeds[data.feeds.length - 1] : null;
        if (latestFeed) {
          form.reset({
            co2Level: latestFeed.field1 ? parseFloat(latestFeed.field1) * CO2_CONVERSION_FACTOR : 0,
            temperature: latestFeed.field2 ? parseFloat(latestFeed.field2) : 25, // Default to 25 if null
            gasLevel: latestFeed.field3 ? parseFloat(latestFeed.field3) : 50, // Default to 50 if null
            threshold: 200,
            phoneNumber: form.getValues().phoneNumber || "",
          });
        }

      } catch (error) {
        console.error("Failed to fetch historical data:", error);
      } finally {
        setFetchingData(false);
      }
    }
    fetchInitialData();
  }, [form]);


  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (historicalData.length === 0) {
      setResult({ shouldSendAlert: false, reason: "Could not perform analysis because historical data is not available.", zScore: null });
      return;
    }
    
    setLoading(true);
    setResult(null);
    try {
      const analysisInput = {
        ...values,
        historicalData: JSON.stringify(historicalData),
      };
      const response = await shouldSendAlert(analysisInput);
      setResult(response);
    } catch (error) {
      console.error("AI Alert Error:", error);
      setResult({ shouldSendAlert: false, reason: "An unexpected error occurred.", zScore: null });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Emission Data Input</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
               <FormField control={form.control} name="phoneNumber" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number for SMS Alert (Optional)</FormLabel>
                    <FormControl>
                        <div className="relative">
                             <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input type="tel" placeholder="e.g., +1 555-123-4567" {...field} className="pl-10" />
                        </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField control={form.control} name="co2Level" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current CO2 Level (ppm)</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="temperature" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Temperature (°C)</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="gasLevel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Gas Level (ppm)</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="threshold" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Alert Threshold (ppm)</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

               <Alert>
                  <BarChart className="h-4 w-4" />
                  <AlertTitle>Historical Data Status</AlertTitle>
                  <AlertDescription>
                    {fetchingData ? "Fetching latest live data..." : `${historicalData.length} recent data points have been loaded automatically for analysis.`}
                  </AlertDescription>
              </Alert>

              <Button type="submit" disabled={loading || fetchingData}>
                {(loading || fetchingData) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Analyze Emissions
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Analysis Result</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
             <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
             </div>
          ) : result ? (
            <div className="space-y-4">
              <Alert variant={result.shouldSendAlert ? "destructive" : "default"}>
                {result.shouldSendAlert ? <AlertCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                <AlertTitle>
                  {result.shouldSendAlert ? "Alert Recommended" : "No Alert Necessary"}
                </AlertTitle>
                <AlertDescription>{result.reason}</AlertDescription>
              </Alert>

              {result.zScore !== null && result.zScore !== undefined && (
                <Alert>
                  <BarChart className="h-4 w-4" />
                  <AlertTitle>Statistical Analysis</AlertTitle>
                  <AlertDescription>
                    The Z-Score for the current CO2 level is <b>{result.zScore.toFixed(2)}</b>.
                    This indicates how many standard deviations the current reading is from the average of the historical data.
                  </AlertDescription>
                </Alert>
              )}

              {result.rootCause && (
                <Alert>
                  <FileQuestion className="h-4 w-4" />
                  <AlertTitle>
                    Potential Root Cause
                  </AlertTitle>
                  <AlertDescription>{result.rootCause}</AlertDescription>
                </Alert>
              )}
            </div>
          ) : (
            <div className="text-center text-muted-foreground h-full flex items-center justify-center">
                <p>Submit emission data to see the analysis.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
