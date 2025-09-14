// src/lib/ml.ts

/**
 * @fileOverview Provides statistical machine learning utilities.
 */

interface DataPoint {
  co2: number;
  [key: string]: any;
}

/**
 * Calculates the mean of the 'co2' values in a dataset.
 */
function calculateMean(data: DataPoint[]): number {
  if (data.length === 0) return 0;
  const sum = data.reduce((acc, item) => acc + item.co2, 0);
  return sum / data.length;
}

/**
 * Calculates the standard deviation of the 'co2' values in a dataset.
 */
function calculateStdDev(data: DataPoint[], mean: number): number {
  if (data.length < 2) return 0; // Standard deviation requires at least 2 points
  const variance = data.reduce((acc, item) => acc + Math.pow(item.co2 - mean, 2), 0) / (data.length - 1);
  return Math.sqrt(variance);
}

/**
 * Analyzes a new data point against historical data using Z-score.
 * @param historicalData - An array of past data points.
 * @param currentCo2Level - The current CO2 level to analyze.
 * @returns An object containing the Z-score and a boolean indicating if it's an anomaly.
 */
export function analyzeAnomaly(historicalData: DataPoint[], currentCo2Level: number): { zScore: number | null; isAnomaly: boolean; } {
  if (historicalData.length < 2) {
    return { zScore: null, isAnomaly: false };
  }

  const mean = calculateMean(historicalData);
  const stdDev = calculateStdDev(historicalData, mean);

  if (stdDev === 0) {
    // If standard deviation is 0, any deviation from the mean is an anomaly
    const isAnomaly = currentCo2Level !== mean;
    return { zScore: isAnomaly ? Infinity : 0, isAnomaly };
  }

  const zScore = (currentCo2Level - mean) / stdDev;

  // A common threshold for anomaly detection is a Z-score of 2 or 3.
  const Z_SCORE_THRESHOLD = 2.5;

  return {
    zScore,
    isAnomaly: Math.abs(zScore) > Z_SCORE_THRESHOLD,
  };
}
