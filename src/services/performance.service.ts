interface PerformanceMetrics {
  name: string;
  duration: number;
  timestamp: number;
  type: 'navigation' | 'resource' | 'measure' | 'mark';
  details?: Record<string, any>;
}

class PerformanceService {
  private metrics: PerformanceMetrics[] = [];
  private observer?: PerformanceObserver;

  constructor() {
    this.initializeObserver();
    this.measureInitialLoad();
  }

  private initializeObserver() {
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      this.observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          this.recordMetric({
            name: entry.name,
            duration: entry.duration,
            timestamp: entry.startTime,
            type: this.getEntryType(entry.entryType),
            details: {
              entryType: entry.entryType,
              startTime: entry.startTime,
              ...(entry as any)
            }
          });
        });
      });

      try {
        this.observer.observe({ 
          entryTypes: ['navigation', 'resource', 'measure', 'mark', 'paint', 'largest-contentful-paint'] 
        });
      } catch (error) {
        console.warn('Performance observer failed to initialize:', error);
      }
    }
  }

  private getEntryType(entryType: string): PerformanceMetrics['type'] {
    switch (entryType) {
      case 'navigation':
        return 'navigation';
      case 'resource':
        return 'resource';
      case 'measure':
        return 'measure';
      case 'mark':
        return 'mark';
      default:
        return 'measure';
    }
  }

  private measureInitialLoad() {
    if (typeof window !== 'undefined') {
      window.addEventListener('load', () => {
        // Measure Core Web Vitals
        this.measureCoreWebVitals();
        
        // Measure custom metrics
        setTimeout(() => {
          this.measureCustomMetrics();
        }, 0);
      });
    }
  }

  private measureCoreWebVitals() {
    // First Contentful Paint
    const fcpEntry = performance.getEntriesByName('first-contentful-paint')[0];
    if (fcpEntry) {
      this.recordMetric({
        name: 'first-contentful-paint',
        duration: fcpEntry.startTime,
        timestamp: Date.now(),
        type: 'measure',
        details: { metric: 'Core Web Vital' }
      });
    }

    // Largest Contentful Paint
    const lcpEntries = performance.getEntriesByType('largest-contentful-paint');
    if (lcpEntries.length > 0) {
      const lcpEntry = lcpEntries[lcpEntries.length - 1];
      this.recordMetric({
        name: 'largest-contentful-paint',
        duration: lcpEntry.startTime,
        timestamp: Date.now(),
        type: 'measure',
        details: { metric: 'Core Web Vital' }
      });
    }

    // Navigation timing
    const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    if (navEntry) {
      this.recordMetric({
        name: 'dom-content-loaded',
        duration: navEntry.domContentLoadedEventEnd - navEntry.domContentLoadedEventStart,
        timestamp: Date.now(),
        type: 'navigation',
        details: { 
          domInteractive: navEntry.domInteractive,
          domComplete: navEntry.domComplete,
          loadEventEnd: navEntry.loadEventEnd
        }
      });
    }
  }

  private measureCustomMetrics() {
    // Measure bundle sizes
    const resourceEntries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    let totalJSSize = 0;
    let totalCSSSize = 0;

    resourceEntries.forEach((entry) => {
      if (entry.name.includes('.js')) {
        totalJSSize += entry.transferSize || 0;
      } else if (entry.name.includes('.css')) {
        totalCSSSize += entry.transferSize || 0;
      }
    });

    this.recordMetric({
      name: 'bundle-size-js',
      duration: totalJSSize,
      timestamp: Date.now(),
      type: 'measure',
      details: { unit: 'bytes', type: 'JavaScript' }
    });

    this.recordMetric({
      name: 'bundle-size-css',
      duration: totalCSSSize,
      timestamp: Date.now(),
      type: 'measure',
      details: { unit: 'bytes', type: 'CSS' }
    });
  }

  // Public API
  mark(name: string, details?: Record<string, any>) {
    if (typeof window !== 'undefined' && performance.mark) {
      performance.mark(name);
    }
    
    this.recordMetric({
      name,
      duration: 0,
      timestamp: Date.now(),
      type: 'mark',
      details
    });
  }

  measure(name: string, startMark?: string, endMark?: string, details?: Record<string, any>) {
    let duration = 0;
    
    if (typeof window !== 'undefined' && performance.measure) {
      try {
        if (startMark && endMark) {
          performance.measure(name, startMark, endMark);
          const measureEntry = performance.getEntriesByName(name, 'measure')[0];
          duration = measureEntry?.duration || 0;
        } else {
          performance.measure(name);
        }
      } catch (error) {
        console.warn('Performance measure failed:', error);
      }
    }

    this.recordMetric({
      name,
      duration,
      timestamp: Date.now(),
      type: 'measure',
      details
    });
  }

  private recordMetric(metric: PerformanceMetrics) {
    this.metrics.push(metric);
    
    // Keep only last 1000 metrics to prevent memory leaks
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-1000);
    }

    // Log performance issues in development
    if (process.env.NODE_ENV === 'development') {
      this.checkPerformanceThresholds(metric);
    }
  }

  private checkPerformanceThresholds(metric: PerformanceMetrics) {
    const thresholds = {
      'first-contentful-paint': 2000,
      'largest-contentful-paint': 2500,
      'dom-content-loaded': 1500,
      'bundle-size-js': 500000, // 500KB
      'bundle-size-css': 100000  // 100KB
    };

    const threshold = thresholds[metric.name as keyof typeof thresholds];
    if (threshold && metric.duration > threshold) {
      console.warn(`Performance threshold exceeded for ${metric.name}:`, {
        actual: metric.duration,
        threshold,
        unit: metric.details?.unit || 'ms'
      });
    }
  }

  getMetrics(): PerformanceMetrics[] {
    return [...this.metrics];
  }

  getMetricsByType(type: PerformanceMetrics['type']): PerformanceMetrics[] {
    return this.metrics.filter(metric => metric.type === type);
  }

  getMetricByName(name: string): PerformanceMetrics | undefined {
    return this.metrics.find(metric => metric.name === name);
  }

  clearMetrics() {
    this.metrics = [];
    if (typeof window !== 'undefined' && performance.clearMarks) {
      performance.clearMarks();
      performance.clearMeasures();
    }
  }

  generateReport(): {
    coreWebVitals: Record<string, number>;
    bundleSizes: Record<string, number>;
    customMetrics: PerformanceMetrics[];
    summary: {
      totalMetrics: number;
      performanceScore: number;
      recommendations: string[];
    };
  } {
    const coreWebVitals: Record<string, number> = {};
    const bundleSizes: Record<string, number> = {};
    const customMetrics: PerformanceMetrics[] = [];

    this.metrics.forEach(metric => {
      if (['first-contentful-paint', 'largest-contentful-paint', 'dom-content-loaded'].includes(metric.name)) {
        coreWebVitals[metric.name] = metric.duration;
      } else if (metric.name.startsWith('bundle-size-')) {
        bundleSizes[metric.name] = metric.duration;
      } else if (metric.type === 'measure' && !metric.name.startsWith('bundle-size-')) {
        customMetrics.push(metric);
      }
    });

    const recommendations: string[] = [];
    let performanceScore = 100;

    // Check Core Web Vitals
    if (coreWebVitals['first-contentful-paint'] > 2000) {
      recommendations.push('Optimize First Contentful Paint (target: <2s)');
      performanceScore -= 10;
    }
    if (coreWebVitals['largest-contentful-paint'] > 2500) {
      recommendations.push('Optimize Largest Contentful Paint (target: <2.5s)');
      performanceScore -= 15;
    }

    // Check bundle sizes
    if (bundleSizes['bundle-size-js'] > 500000) {
      recommendations.push('Reduce JavaScript bundle size (target: <500KB)');
      performanceScore -= 10;
    }
    if (bundleSizes['bundle-size-css'] > 100000) {
      recommendations.push('Reduce CSS bundle size (target: <100KB)');
      performanceScore -= 5;
    }

    return {
      coreWebVitals,
      bundleSizes,
      customMetrics,
      summary: {
        totalMetrics: this.metrics.length,
        performanceScore: Math.max(0, performanceScore),
        recommendations
      }
    };
  }

  destroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    this.clearMetrics();
  }
}

export const performanceService = new PerformanceService();