import { render, RenderOptions } from '@testing-library/react';
import { ReactElement, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';

// ============================================
// TEST QUERY CLIENT
// ============================================

export const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
      mutations: {
        retry: false,
      },
    },
  });

// ============================================
// CUSTOM RENDER WITH ALL PROVIDERS
// ============================================

interface AllProvidersProps {
  children: ReactNode;
}

const AllProviders = ({ children }: AllProvidersProps) => {
  const queryClient = createTestQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

const customRender = (ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) =>
  render(ui, { wrapper: AllProviders, ...options });

export * from '@testing-library/react';
export { customRender as render };

// ============================================
// USER EVENT SETUP
// ============================================

import userEvent from '@testing-library/user-event';

export const setupUser = () => userEvent.setup();

// ============================================
// WAIT UTILITIES
// ============================================

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const waitForNextTick = () => new Promise((resolve) => setTimeout(resolve, 0));

// ============================================
// MOCK ROUTER HELPERS
// ============================================

export const createMockRouter = () => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  pathname: '/',
  query: {},
  asPath: '/',
  route: '/',
  basePath: '',
  isReady: true,
  isLocaleDomain: false,
  isPreview: false,
});

// ============================================
// SCREEN SIZE MOCKS
// ============================================

export const mockMobile = () => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: 375,
  });
  
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: 667,
  });
  
  window.dispatchEvent(new Event('resize'));
};

export const mockTablet = () => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: 768,
  });
  
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: 1024,
  });
  
  window.dispatchEvent(new Event('resize'));
};

export const mockDesktop = () => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: 1920,
  });
  
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: 1080,
  });
  
  window.dispatchEvent(new Event('resize'));
};

// ============================================
// MOCK CLIPBOARD
// ============================================

export const mockClipboard = () => {
  Object.assign(navigator, {
    clipboard: {
      writeText: vi.fn().mockResolvedValue(undefined),
      readText: vi.fn().mockResolvedValue(''),
    },
  });
};

// ============================================
// MOCK FILE UPLOAD
// ============================================

export const createMockFile = (
  name: string,
  content: string,
  type = 'text/plain'
): File => {
  const blob = new Blob([content], { type });
  return new File([blob], name, { type });
};

export const createMockFileList = (files: File[]): FileList => {
  const fileList: Partial<FileList> = {
    length: files.length,
    item: (index: number) => files[index] || null,
  };
  
  files.forEach((file, index) => {
    (fileList as Record<number, File>)[index] = file;
  });
  
  return fileList as FileList;
};

// ============================================
// CONSOLE MOCK HELPERS
// ============================================

export const suppressConsoleError = () => {
  const originalError = console.error;
  beforeAll(() => {
    console.error = vi.fn();
  });
  afterAll(() => {
    console.error = originalError;
  });
};

export const suppressConsoleWarn = () => {
  const originalWarn = console.warn;
  beforeAll(() => {
    console.warn = vi.fn();
  });
  afterAll(() => {
    console.warn = originalWarn;
  });
};

// ============================================
// FORM HELPERS
// ============================================

export const fillForm = async (fields: Record<string, string>) => {
  const user = setupUser();
  
  for (const [name, value] of Object.entries(fields)) {
    const input = screen.getByLabelText(new RegExp(name, 'i'));
    await user.clear(input);
    await user.type(input, value);
  }
};

export const submitForm = async () => {
  const user = setupUser();
  const submitButton = screen.getByRole('button', { name: /submit/i });
  await user.click(submitButton);
};

// ============================================
// ASYNC HELPERS
// ============================================

export const waitForLoadingToFinish = () =>
  waitFor(() => {
    expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
  });

export const waitForErrorToAppear = (errorMessage?: string) =>
  waitFor(() => {
    if (errorMessage) {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    } else {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    }
  });

// ============================================
// IMPORT MOCK HELPERS
// ============================================

import { vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
