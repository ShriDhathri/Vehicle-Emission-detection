"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Calendar, AlertTriangle, CheckCircle } from "lucide-react";
import { addYears, differenceInDays, format } from "date-fns";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface PucStatusCardProps {
  lastTestDate: Date | null;
}

export function PucStatusCard({ lastTestDate }: PucStatusCardProps) {
  if (!lastTestDate) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">PUC Certificate Status</CardTitle>
          <FileText className="h-6 w-6 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">
            No test date set. Please update your <Link href="/dashboard/profile" className="underline">profile</Link>.
          </div>
        </CardContent>
      </Card>
    );
  }

  const expiryDate = addYears(lastTestDate, 1);
  const daysRemaining = differenceInDays(expiryDate, new Date());
  
  const getStatus = () => {
    if (daysRemaining <= 0) {
      return {
        text: "Expired",
        color: "text-red-500",
        icon: <AlertTriangle className="h-6 w-6 text-red-500" />
      };
    }
    if (daysRemaining <= 30) {
      return {
        text: "Expires Soon",
        color: "text-yellow-500",
        icon: <AlertTriangle className="h-6 w-6 text-yellow-500" />
      };
    }
    return {
      text: "Valid",
      color: "text-green-400",
      icon: <CheckCircle className="h-6 w-6 text-green-400" />
    };
  };

  const status = getStatus();

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">PUC Certificate Status</CardTitle>
        {status.icon}
      </CardHeader>
      <CardContent>
        <div className={cn("text-2xl font-bold", status.color)}>{status.text}</div>
        <div className="text-xs text-muted-foreground">
            {daysRemaining > 0 
                ? `Expires in ${daysRemaining} days on ${format(expiryDate, "PPP")}`
                : `Expired on ${format(expiryDate, "PPP")}`
            }
        </div>
      </CardContent>
    </Card>
  );
}
