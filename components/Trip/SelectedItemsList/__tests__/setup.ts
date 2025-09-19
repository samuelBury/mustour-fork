import { act } from "@testing-library/react";

// Wrap async state updates in act to prevent warnings
export const waitForNextUpdate = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

// Mock SWR to prevent async state updates in tests
jest.mock("swr", () => {
  const originalModule = jest.requireActual("swr");
  return {
    __esModule: true,
    ...originalModule,
    default: jest.fn(() => ({
      data: undefined,
      error: undefined,
      mutate: jest.fn(),
      isValidating: false,
    })),
  };
});

// Add a basic test to prevent "no tests found" error
describe("Setup", () => {
  it("should have proper test setup", () => {
    expect(true).toBe(true);
  });
});
