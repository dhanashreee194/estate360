/// <reference types="vite/client" />
/// <reference types="@testing-library/jest-dom" />

declare namespace jest {
  interface Matchers<R> {
    toBeInTheDocument(): R;
    toBeVisible(): R;
    toBeDisabled(): R;
    toHaveClass(...classNames: string[]): R;
    toHaveTextContent(
      text: string | RegExp,
      options?: { normalizeWhitespace?: boolean }
    ): R;
    toBeInTheDOM(container?: HTMLElement | null): R;
    toHaveAttribute(attr: string, value?: any): R;
    toHaveValue(value?: string | string[] | number): R;
    toBeChecked(): R;
  }
}

// Add global test utilities
declare global {
  namespace NodeJS {
    interface Global {
      __REDUX_DEVTOOLS_EXTENSION_COMPOSE__?: typeof compose;
    }
  }
}

export {};
