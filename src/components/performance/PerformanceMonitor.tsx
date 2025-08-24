import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { performanceService } from '@/services/performance.service';
import { Activity, Zap, Package, AlertTriangle, CheckCircle } from 'lucide-react';

interface PerformanceReport {
  coreWebVitals: Record<string, number>;
  bundleSizes: Record<string, number>;
  customMetrics: any[];
  summary: {
    totalMetrics: number;
    performanceScore: number;
    recommendations: string[];
  };
}

export const PerformanceMonitor: React.FC = () => {
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Only show in development
    if (process.env.NODE_ENV === 'development') {
      setIsVisible(true);
      generateReport();
    }
  }, []);

  const generateReport = () => {
    const newReport = performanceService.generateReport();
    setReport(newReport);
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreIcon = (score: number) => {
    if (score >= 90) return <CheckCircle className="w-4 h-4 text-green-600" />;
    if (score >= 70) return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
    return <AlertTriangle className="w-4 h-4 text-red-600" />;
  };

  if (!isVisible || !report) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Card className="w-96 max-h-96 overflow-hidden shadow-lg">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              <h3 className="font-semibold">Performance Monitor</h3>
            </div>
            <div className="flex items-center gap-2">
              {getScoreIcon(report.summary.performanceScore)}
              <span className={`font-bold ${getScoreColor(report.summary.performanceScore)}`}>
                {report.summary.performanceScore}
              </span>
            </div>
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto">
          <Tabs defaultValue="vitals" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="vitals">Vitals</TabsTrigger>
              <TabsTrigger value="bundles">Bundles</TabsTrigger>
              <TabsTrigger value="recommendations">Tips</TabsTrigger>
            </TabsList>

            <TabsContent value="vitals" className="p-4 space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-4 h-4" />
                <span className="font-medium">Core Web Vitals</span>
              </div>
              
              {Object.entries(report.coreWebVitals).map(([metric, value]) => (
                <div key={metric} className="flex justify-between items-center">
                  <span className="text-sm capitalize">
                    {metric.replace(/-/g, ' ')}
                  </span>
                  <Badge variant={value > 2000 ? 'destructive' : value > 1500 ? 'secondary' : 'default'}>
                    {formatTime(value)}
                  </Badge>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="bundles" className="p-4 space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Package className="w-4 h-4" />
                <span className="font-medium">Bundle Sizes</span>
              </div>
              
              {Object.entries(report.bundleSizes).map(([bundle, size]) => (
                <div key={bundle} className="flex justify-between items-center">
                  <span className="text-sm capitalize">
                    {bundle.replace('bundle-size-', '').toUpperCase()}
                  </span>
                  <Badge variant={size > 500000 ? 'destructive' : size > 250000 ? 'secondary' : 'default'}>
                    {formatBytes(size)}
                  </Badge>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="recommendations" className="p-4 space-y-2">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4" />
                <span className="font-medium">Recommendations</span>
              </div>
              
              {report.summary.recommendations.length > 0 ? (
                report.summary.recommendations.map((rec, index) => (
                  <div key={index} className="text-sm p-2 bg-yellow-50 rounded border-l-2 border-yellow-400">
                    {rec}
                  </div>
                ))
              ) : (
                <div className="text-sm p-2 bg-green-50 rounded border-l-2 border-green-400">
                  All performance metrics look good! 🎉
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <div className="p-4 border-t">
          <Button onClick={generateReport} size="sm" className="w-full">
            Refresh Report
          </Button>
        </div>
      </Card>
    </div>
  );
};