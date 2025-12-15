import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import ClientForm from "@/components/Reservation/ClientForm/ClientForm";
import { useClientSearch } from "@/hooks/useClientSearch";
import { mockClient } from "@/__mocks__/reservation.fixtures";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExtendedTemporaryClientSchema, ExtendedTemporaryClientData } from "@/types/reservation";

// Mock hooks
jest.mock("@/hooks/useClientSearch");
jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => <img {...props} />,
}));

// Mock des composants form
jest.mock("@/components/Form/LabelBlock", () => ({
  __esModule: true,
  default: ({ children, label, error }: any) => (
    <div>
      <label>{label}</label>
      {error && <span role="alert">{error}</span>}
      {children}
    </div>
  ),
}));

jest.mock("@/components/Form/Input", () => ({
  __esModule: true,
  default: React.forwardRef((props: any, ref: any) => (
    <input {...props} ref={ref} />
  )),
}));

jest.mock("@/components/Form/Select", () => ({
  __esModule: true,
  default: ({ options, ...props }: any) => (
    <select {...props}>
      {options?.map((opt: any) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
}));

jest.mock("@/components/Form/RatingSimple", () => ({
  __esModule: true,
  default: ({ value, onChange }: any) => (
    <div>
      {[1, 2, 3, 4, 5].map((rating) => (
        <button
          key={rating}
          type="button"
          onClick={() => onChange(rating)}
          aria-label={`Rate ${rating}`}
        >
          {rating <= value ? "★" : "☆"}
        </button>
      ))}
    </div>
  ),
}));

jest.mock("@/components/Flag", () => ({
  __esModule: true,
  default: ({ country }: any) => <span>Flag: {country}</span>,
}));

jest.mock("@/components/Reservation/PassengerTable/PassengerTable", () => ({
  __esModule: true,
  default: () => <div data-testid="passenger-table">PassengerTable Mock</div>,
}));

jest.mock("@/hooks/useLinkedClients", () => ({
  useLinkedClients: () => ({ linkedClients: [] }),
}));

jest.mock("@/hooks/useSeatSummary", () => ({
  useSeatSummary: () => null,
}));

jest.mock("@/components/Reservation/ClientForm/FlightSummary", () => ({
  FlightSummary: () => null,
}));

describe("ClientForm Component", () => {
  const TestWrapper = ({
    companies = [],
    visibleFields
  }: {
    companies?: { label: string; value: string }[];
    visibleFields?: {
      civility?: boolean;
      firstName?: boolean;
      lastName?: boolean;
      email?: boolean;
      phone?: boolean;
      birthDate?: boolean;
      birthPlace?: boolean;
      nationality?: boolean;
      profession?: boolean;
      rating?: boolean;
      info?: boolean;
      company?: boolean;
    };
  }) => {
    const form = useForm<ExtendedTemporaryClientData>({
      resolver: zodResolver(ExtendedTemporaryClientSchema),
      defaultValues: {
        civility: "",
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        birthDate: "",
        birthPlace: "",
        nationality: "",
        profession: "",
        rating: 0,
        info: "",
        company: "",
      },
    });

    return (
      <ClientForm
        register={form.register}
        control={form.control}
        errors={form.formState.errors}
        watch={form.watch}
        setValue={form.setValue}
        companies={companies}
        visibleFields={visibleFields}
      />
    );
  };

  const defaultCompanies = [
    { label: "Company A", value: "company-a" },
    { label: "Company B", value: "company-b" },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (useClientSearch as jest.Mock).mockReturnValue({
      searchResults: [],
      triggerSearch: jest.fn(),
      selectClient: jest.fn(),
    });
  });

  describe("Rendering", () => {
    it("should render all form fields", () => {
      render(
        <TestWrapper
          companies={defaultCompanies}
          visibleFields={{
            civility: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            birthDate: true,
            birthPlace: true,
            nationality: true,
            profession: true,
            rating: true,
            info: true,
            company: true,
          }}
        />
      );

      expect(screen.getByText("Civilité")).toBeInTheDocument();
      expect(screen.getByText("Nom")).toBeInTheDocument();
      expect(screen.getByText("Prénom")).toBeInTheDocument();
      expect(screen.getByText("Email")).toBeInTheDocument();
      expect(screen.getByText("Téléphone")).toBeInTheDocument();
      expect(screen.getByText("Né le")).toBeInTheDocument();
      expect(screen.getByText("Né à")).toBeInTheDocument();
      expect(screen.getByText("Nationalité")).toBeInTheDocument();
      expect(screen.getByText("Profession")).toBeInTheDocument();
      expect(screen.getByText("Note")).toBeInTheDocument();
      expect(screen.getByText("Informations")).toBeInTheDocument();
      expect(screen.getByText("Société")).toBeInTheDocument();
    });

    it("should display age when birthDate is provided", () => {
      const TestWrapperWithDate = () => {
        const form = useForm<ExtendedTemporaryClientData>({
          resolver: zodResolver(ExtendedTemporaryClientSchema),
          defaultValues: {
            birthDate: "1990-01-01",
            civility: "",
            firstName: "",
            lastName: "",
            email: "",
            phone: "",
            birthPlace: "",
            nationality: "",
            profession: "",
            rating: 0,
            info: "",
            company: "",
          },
        });

        return (
          <ClientForm
            register={form.register}
            control={form.control}
            errors={form.formState.errors}
            watch={form.watch}
            setValue={form.setValue}
            companies={defaultCompanies}
            visibleFields={{ birthDate: true }}
          />
        );
      };

      render(<TestWrapperWithDate />);

      expect(screen.getByText("Age")).toBeInTheDocument();
    });

    it("should display flag when nationality is selected", () => {
      const TestWrapperWithNationality = () => {
        const form = useForm<ExtendedTemporaryClientData>({
          resolver: zodResolver(ExtendedTemporaryClientSchema),
          defaultValues: {
            nationality: "FR",
            civility: "",
            firstName: "",
            lastName: "",
            email: "",
            phone: "",
            birthDate: "",
            birthPlace: "",
            profession: "",
            rating: 0,
            info: "",
            company: "",
          },
        });

        return (
          <ClientForm
            register={form.register}
            control={form.control}
            errors={form.formState.errors}
            watch={form.watch}
            setValue={form.setValue}
            companies={defaultCompanies}
            visibleFields={{ nationality: true }}
          />
        );
      };

      render(<TestWrapperWithNationality />);

      expect(screen.getByText("Flag: FR")).toBeInTheDocument();
    });

    it("should not render companies select when no companies provided", () => {
      render(<TestWrapper companies={[]} />);

      expect(screen.queryByText("Société")).not.toBeInTheDocument();
    });
  });

  describe("Client Search", () => {
    it("should trigger search when typing in searchable fields", async () => {
      const mockTriggerSearch = jest.fn();
      (useClientSearch as jest.Mock).mockReturnValue({
        searchResults: [],
        triggerSearch: mockTriggerSearch,
        selectClient: jest.fn(),
      });

      const { container } = render(<TestWrapper companies={defaultCompanies} />);
      const lastNameInput = container.querySelector('input[name="lastName"]');

      if (lastNameInput) {
        await userEvent.type(lastNameInput, "Dupont");
      }

      await waitFor(() => {
        expect(mockTriggerSearch).toHaveBeenCalledWith("Dupont", "lastName");
      });
    });

    it("should populate form fields when client is selected", async () => {
      const mockSetValue = jest.fn();
      
      const TestWrapperWithMockSetValue = () => {
        const form = useForm<ExtendedTemporaryClientData>({
          resolver: zodResolver(ExtendedTemporaryClientSchema),
          defaultValues: {
            civility: "",
            firstName: "",
            lastName: "",
            email: "",
            phone: "",
            birthDate: "",
            birthPlace: "",
            nationality: "",
            profession: "",
            rating: 0,
            info: "",
            company: "",
          },
        });
        
        // Override setValue with mock
        React.useEffect(() => {
          const { onClientSelect } = (useClientSearch as jest.Mock).mock.calls[0][0];
          if (onClientSelect) {
            // Simulate client selection
            onClientSelect(mockClient);
          }
        }, []);
        
        return (
          <ClientForm
            register={form.register}
            control={form.control}
            errors={form.formState.errors}
            watch={form.watch}
            setValue={mockSetValue}
            companies={defaultCompanies}
          />
        );
      };

      (useClientSearch as jest.Mock).mockReturnValue({
        searchResults: [],
        triggerSearch: jest.fn(),
        selectClient: jest.fn(),
      });

      render(<TestWrapperWithMockSetValue />);

      await waitFor(() => {
        expect(mockSetValue).toHaveBeenCalledWith(
          "firstName",
          mockClient.firstName,
          expect.objectContaining({ shouldValidate: true })
        );
      });
    });
  });

  describe("Form Validation", () => {
    it("should display error messages", () => {
      const TestWrapperWithErrors = () => {
        const form = useForm<ExtendedTemporaryClientData>({
          resolver: zodResolver(ExtendedTemporaryClientSchema),
          defaultValues: {
            civility: "",
            firstName: "",
            lastName: "",
            email: "",
            phone: "",
            birthDate: "",
            birthPlace: "",
            nationality: "",
            profession: "",
            rating: 0,
            info: "",
            company: "",
          },
        });
        
        // Manually set errors for testing
        const errors = {
          firstName: { message: "Le prénom est requis" },
          email: { message: "L'email est invalide" },
        };
        
        return (
          <ClientForm
            register={form.register}
            control={form.control}
            errors={errors as any}
            watch={form.watch}
            setValue={form.setValue}
            companies={defaultCompanies}
          />
        );
      };

      render(<TestWrapperWithErrors />);

      expect(screen.getByText("Le prénom est requis")).toBeInTheDocument();
      expect(screen.getByText("L'email est invalide")).toBeInTheDocument();
    });
  });
});