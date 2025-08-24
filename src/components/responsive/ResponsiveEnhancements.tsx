import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface ResponsiveEnhancementsProps {
  children: React.ReactNode;
}

interface ViewportInfo {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  orientation: 'portrait' | 'landscape';
}

export function ResponsiveEnhancements({ children }: ResponsiveEnhancementsProps) {
  const [viewport, setViewport] = useState<ViewportInfo>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    orientation: 'landscape',
  });

  useEffect(() => {
    const updateViewport = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isMobile = width < 768;
      const isTablet = width >= 768 && width < 1024;
      const isDesktop = width >= 1024;
      const orientation = height > width ? 'portrait' : 'landscape';

      setViewport({
        width,
        height,
        isMobile,
        isTablet,
        isDesktop,
        orientation,
      });

      // Apply viewport classes to document root
      const root = document.documentElement;
      root.classList.toggle('mobile', isMobile);
      root.classList.toggle('tablet', isTablet);
      root.classList.toggle('desktop', isDesktop);
      root.classList.toggle('portrait', orientation === 'portrait');
      root.classList.toggle('landscape', orientation === 'landscape');

      // Set CSS custom properties for dynamic sizing
      root.style.setProperty('--viewport-width', `${width}px`);
      root.style.setProperty('--viewport-height', `${height}px`);
      root.style.setProperty('--safe-area-inset-top', 'env(safe-area-inset-top, 0px)');
      root.style.setProperty('--safe-area-inset-bottom', 'env(safe-area-inset-bottom, 0px)');
      root.style.setProperty('--safe-area-inset-left', 'env(safe-area-inset-left, 0px)');
      root.style.setProperty('--safe-area-inset-right', 'env(safe-area-inset-right, 0px)');
    };

    // Initial update
    updateViewport();

    // Listen for resize events
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);

    // Cleanup
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
    };
  }, []);

  // Apply responsive container classes
  const containerClasses = cn(
    'min-h-screen',
    'transition-all duration-200 ease-in-out',
    {
      'mobile-layout': viewport.isMobile,
      'tablet-layout': viewport.isTablet,
      'desktop-layout': viewport.isDesktop,
      'portrait-layout': viewport.orientation === 'portrait',
      'landscape-layout': viewport.orientation === 'landscape',
    }
  );

  return (
    <div className={containerClasses} data-viewport={JSON.stringify(viewport)}>
      {children}
      
      {/* Development viewport indicator */}
      {process.env.NODE_ENV === 'development' && (
        <div className="fixed top-2 right-2 z-50 bg-black/80 text-white text-xs px-2 py-1 rounded font-mono">
          {viewport.width}×{viewport.height} {viewport.isMobile ? 'Mobile' : viewport.isTablet ? 'Tablet' : 'Desktop'} {viewport.orientation}
        </div>
      )}
    </div>
  );
}