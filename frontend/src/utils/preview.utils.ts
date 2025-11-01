/**
 * Preview Utilities
 * Functions for code bundling, device presets, and preview HTML generation
 */

import type { DevicePreset, DeviceType } from '../types/preview.types';
import type { FileNode } from '../types/editor.types';

// Device Presets
export const DEVICE_PRESETS: Record<DeviceType, DevicePreset> = {
  mobile: {
    name: 'iPhone 14 Pro',
    type: 'mobile',
    width: 393,
    height: 852,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15',
    icon: '📱',
  },
  tablet: {
    name: 'iPad Pro 11"',
    type: 'tablet',
    width: 834,
    height: 1194,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15',
    icon: '📱',
  },
  desktop: {
    name: 'Desktop',
    type: 'desktop',
    width: 1920,
    height: 1080,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    icon: '💻',
  },
};

// Zoom level options
export const ZOOM_LEVELS = [0.5, 0.75, 1, 1.25, 1.5] as const;

/**
 * Get device preset by type
 */
export function getDevicePreset(device: DeviceType): DevicePreset {
  return DEVICE_PRESETS[device];
}

/**
 * Get dimensions for device with orientation
 */
export function getDeviceDimensions(
  device: DeviceType,
  orientation: 'portrait' | 'landscape'
): { width: number; height: number } {
  const preset = getDevicePreset(device);
  
  if (orientation === 'landscape' && device !== 'desktop') {
    return {
      width: preset.height,
      height: preset.width,
    };
  }
  
  return {
    width: preset.width,
    height: preset.height,
  };
}

/**
 * Extract file content by extension
 */
function getFilesByExtension(files: FileNode[], extensions: string[]): FileNode[] {
  const result: FileNode[] = [];
  
  function traverse(nodes: FileNode[]) {
    for (const node of nodes) {
      if (node.type === 'file' && extensions.some(ext => node.path.endsWith(ext))) {
        result.push(node);
      }
      if (node.children) {
        traverse(node.children);
      }
    }
  }
  
  traverse(files);
  return result;
}

/**
 * Bundle HTML, CSS, and JS files into a single HTML document
 */
export function bundleCode(files: FileNode[]): string {
  // Get files by type
  const htmlFiles = getFilesByExtension(files, ['.html', '.htm']);
  const cssFiles = getFilesByExtension(files, ['.css', '.scss']);
  const jsFiles = getFilesByExtension(files, ['.js', '.jsx', '.ts', '.tsx']);
  
  // Extract HTML content
  let htmlContent = '';
  if (htmlFiles.length > 0) {
    // Use first HTML file as base
    htmlContent = htmlFiles[0].content || '';
  } else {
    // Create default HTML structure
    htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview</title>
</head>
<body>
  <div id="root"></div>
</body>
</html>
    `.trim();
  }
  
  // Inject CSS
  if (cssFiles.length > 0) {
    const cssContent = cssFiles.map(f => f.content || '').join('\n\n');
    const styleTag = `\n  <style>\n${cssContent}\n  </style>`;
    
    // Insert before </head> or at the end
    if (htmlContent.includes('</head>')) {
      htmlContent = htmlContent.replace('</head>', `${styleTag}\n</head>`);
    } else {
      htmlContent = htmlContent.replace('<html', `${styleTag}\n<html`);
    }
  }
  
  // Inject JavaScript
  if (jsFiles.length > 0) {
    const jsContent = jsFiles.map(f => f.content || '').join('\n\n');
    const scriptTag = `\n  <script>\n${jsContent}\n  </script>`;
    
    // Insert before </body> or at the end
    if (htmlContent.includes('</body>')) {
      htmlContent = htmlContent.replace('</body>', `${scriptTag}\n</body>`);
    } else {
      htmlContent += scriptTag;
    }
  }
  
  return htmlContent;
}

/**
 * Create console interceptor script
 */
function getConsoleInterceptor(): string {
  return `
<script>
  (function() {
    const originalConsole = {
      log: console.log,
      info: console.info,
      warn: console.warn,
      error: console.error,
    };
    
    function sendToParent(level, args) {
      try {
        window.parent.postMessage({
          type: 'console',
          payload: {
            level: level,
            message: args.map(arg => {
              try {
                return typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg);
              } catch (e) {
                return String(arg);
              }
            }).join(' '),
            args: args,
          }
        }, '*');
      } catch (e) {
        // Silently fail if postMessage fails
      }
    }
    
    console.log = function(...args) {
      originalConsole.log.apply(console, args);
      sendToParent('log', args);
    };
    
    console.info = function(...args) {
      originalConsole.info.apply(console, args);
      sendToParent('info', args);
    };
    
    console.warn = function(...args) {
      originalConsole.warn.apply(console, args);
      sendToParent('warn', args);
    };
    
    console.error = function(...args) {
      originalConsole.error.apply(console, args);
      sendToParent('error', args);
    };
  })();
</script>
  `.trim();
}

/**
 * Create error handler script
 */
function getErrorHandler(): string {
  return `
<script>
  window.addEventListener('error', function(event) {
    window.parent.postMessage({
      type: 'error',
      payload: {
        message: event.message,
        stack: event.error?.stack,
        line: event.lineno,
        column: event.colno,
        filename: event.filename,
      }
    }, '*');
  });
  
  window.addEventListener('unhandledrejection', function(event) {
    window.parent.postMessage({
      type: 'error',
      payload: {
        message: 'Unhandled Promise Rejection: ' + event.reason,
        stack: event.reason?.stack,
      }
    }, '*');
  });
  
  // Send ready message
  window.addEventListener('load', function() {
    window.parent.postMessage({
      type: 'ready',
      payload: null
    }, '*');
  });
</script>
  `.trim();
}

/**
 * Create complete preview HTML with runtime scripts
 */
export function createPreviewHTML(files: FileNode[]): string {
  let html = bundleCode(files);
  
  // Inject console interceptor and error handler
  const runtimeScripts = `\n${getConsoleInterceptor()}\n${getErrorHandler()}`;
  
  // Insert before first </script> or before </head>
  if (html.includes('</script>')) {
    html = html.replace('</script>', `</script>${runtimeScripts}`);
  } else if (html.includes('</head>')) {
    html = html.replace('</head>', `${runtimeScripts}\n</head>`);
  } else {
    // Insert at the beginning of body
    if (html.includes('<body>')) {
      html = html.replace('<body>', `<body>${runtimeScripts}`);
    } else {
      html += runtimeScripts;
    }
  }
  
  return html;
}

/**
 * Generate unique ID for logs and errors
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Format timestamp for display
 */
export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

/**
 * Get console level color
 */
export function getConsoleLevelColor(level: string): string {
  switch (level) {
    case 'log':
    case 'info':
      return 'text-blue-600 dark:text-blue-400';
    case 'warn':
      return 'text-yellow-600 dark:text-yellow-400';
    case 'error':
      return 'text-red-600 dark:text-red-400';
    default:
      return 'text-gray-600 dark:text-gray-400';
  }
}

/**
 * Get console level icon
 */
export function getConsoleLevelIcon(level: string): string {
  switch (level) {
    case 'log':
    case 'info':
      return 'ℹ️';
    case 'warn':
      return '⚠️';
    case 'error':
      return '❌';
    default:
      return '📝';
  }
}
