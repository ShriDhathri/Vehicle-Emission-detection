import { EmissionAlertForm } from "@/components/dashboard/emission-alert-form";

export default function EmissionAlertPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Emission Alert
        </h1>
        <p className="text-muted-foreground">
          Use our AI tool to determine if current emission levels warrant an alert based on historical data.
        </p>
      </div>
      <EmissionAlertForm />
    </div>
  );
}
