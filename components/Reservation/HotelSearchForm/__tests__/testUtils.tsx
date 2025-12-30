import { ReactElement } from "react";
import { render, RenderOptions } from "@testing-library/react";
import { HotelSearchFormProvider } from "../HotelSearchFormContext";
import { PassengerInfo } from "../types";

interface WrapperProps {
  children: React.ReactNode;
  passengers?: PassengerInfo[];
  initialRoomCount?: number;
}

function TestProviders({
  children,
  passengers = [],
  initialRoomCount = 1,
}: WrapperProps) {
  return (
    <HotelSearchFormProvider
      passengers={passengers}
      initialRoomCount={initialRoomCount}
    >
      {children}
    </HotelSearchFormProvider>
  );
}

interface CustomRenderOptions extends Omit<RenderOptions, "wrapper"> {
  passengers?: PassengerInfo[];
  initialRoomCount?: number;
}

function customRender(ui: ReactElement, options?: CustomRenderOptions) {
  const { passengers, initialRoomCount, ...renderOptions } = options || {};

  return render(ui, {
    wrapper: ({ children }) => (
      <TestProviders passengers={passengers} initialRoomCount={initialRoomCount}>
        {children}
      </TestProviders>
    ),
    ...renderOptions,
  });
}

export * from "@testing-library/react";
export { customRender as render };
