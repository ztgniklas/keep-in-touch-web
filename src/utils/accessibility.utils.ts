import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
import { ReactElement } from 'react';

// Extend Jest matchers
expect.extend(toHaveNoViolations);

/**
 * Test component for accessibility violations
 */
export async function testAccessibility(component: ReactElement, options?: object) {
  const { container } = render(component);
  const results = await axe(container, options as any);
  expect(results).toHaveNoViolations();
}

/**
 * Test component with specific accessibility rules
 */
export async function testAccessibilityWithRules(
  component: ReactElement,
  rules: string[]
) {
  const { container } = render(component);
  const results = await axe(container, {
    rules: rules.reduce((acc, rule) => {
      acc[rule] = { enabled: true };
      return acc;
    }, {} as Record<string, { enabled: boolean }>)
  });
  expect(results).toHaveNoViolations();
}

/**
 * Test keyboard navigation
 */
export function testKeyboardNavigation(element: HTMLElement) {
  const focusableElements = element.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  
  return {
    focusableCount: focusableElements.length,
    firstFocusable: focusableElements[0] as HTMLElement,
    lastFocusable: focusableElements[focusableElements.length - 1] as HTMLElement,
    allFocusable: Array.from(focusableElements) as HTMLElement[]
  };
}

/**
 * Test ARIA attributes
 */
export function testAriaAttributes(element: HTMLElement) {
  const ariaAttributes = Array.from(element.attributes)
    .filter(attr => attr.name.startsWith('aria-'))
    .reduce((acc, attr) => {
      acc[attr.name] = attr.value;
      return acc;
    }, {} as Record<string, string>);
    
  return ariaAttributes;
}

/**
 * Test color contrast
 */
export function testColorContrast(element: HTMLElement) {
  const styles = window.getComputedStyle(element);
  const backgroundColor = styles.backgroundColor;
  const color = styles.color;
  
  return {
    backgroundColor,
    color,
    // Note: Actual contrast calculation would require a color contrast library
    hasBackgroundColor: backgroundColor !== 'rgba(0, 0, 0, 0)',
    hasTextColor: color !== 'rgba(0, 0, 0, 0)'
  };
}

/**
 * Test semantic HTML structure
 */
export function testSemanticStructure(element: HTMLElement) {
  const semanticElements = [
    'header', 'nav', 'main', 'section', 'article', 
    'aside', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'
  ];
  
  const foundElements = semanticElements.reduce((acc, tag) => {
    const elements = element.querySelectorAll(tag);
    if (elements.length > 0) {
      acc[tag] = elements.length;
    }
    return acc;
  }, {} as Record<string, number>);
  
  return foundElements;
}

/**
 * Test screen reader content
 */
export function testScreenReaderContent(element: HTMLElement) {
  const srOnlyElements = element.querySelectorAll('.sr-only');
  const ariaLabels = element.querySelectorAll('[aria-label]');
  const ariaDescribedBy = element.querySelectorAll('[aria-describedby]');
  
  return {
    screenReaderOnlyCount: srOnlyElements.length,
    ariaLabelCount: ariaLabels.length,
    ariaDescribedByCount: ariaDescribedBy.length
  };
}