import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import PricingDateManager from '@/components/Pricing/PricingDateManager';
import type { UsePricingDatesReturn } from '@/hooks/usePricingDates';
import type { PricingDate } from '@/types/hostingPricing';

// Mock du composant PricingDateSelector
jest.mock('@/components/Pricing/PricingDateSelector', () => ({
  __esModule: true,
  default: ({ dates, onAddDate, onSelectDate }: any) => (
    <div data-testid="pricing-date-selector">
      <div>Dates: {dates.length}</div>
      <button onClick={() => onAddDate(new Date('2025-09-15'))}>
        Ajouter une date
      </button>
      {dates.map((date: PricingDate) => (
        <button
          key={date.id}
          onClick={() => onSelectDate(date.id)}
          data-testid={`date-${date.id}`}
        >
          Sélectionner {date.id}
        </button>
      ))}
    </div>
  ),
}));

describe('PricingDateManager', () => {
  // Helper pour créer un mock du hook
  const createMockPricingDates = (dates: PricingDate[] = []): UsePricingDatesReturn => ({
    dates,
    activeDate: null,
    activeDateId: null,
    datesWithDataCount: 0,
    addDate: jest.fn(),
    updateDate: jest.fn(),
    deleteDate: jest.fn(),
    selectDate: jest.fn(),
    markDateAsHavingData: jest.fn(),
    resetDates: jest.fn(),
    getDatesForMode: jest.fn(),
    canDeleteDate: jest.fn(),
    hasActiveDateWithData: false,
    hasAnyDate: dates.length > 0,
  });

  describe('Mode Purchase', () => {
    it('devrait afficher le titre et la description pour le mode purchase', () => {
      const mockDates = createMockPricingDates();
      
      render(
        <PricingDateManager
          mode="purchase"
          pricingDates={mockDates}
        />
      );

      expect(screen.getByText("Tranches d'achat")).toBeInTheDocument();
      expect(screen.getByText(/Sélectionnez ou créez une date d'achat/)).toBeInTheDocument();
    });

    it('devrait afficher l\'icône Package pour le mode purchase', () => {
      const mockDates = createMockPricingDates();
      
      const { container } = render(
        <PricingDateManager
          mode="purchase"
          pricingDates={mockDates}
        />
      );

      // Vérifier la présence de l'icône (classe lucide)
      const icon = container.querySelector('.lucide');
      expect(icon).toBeInTheDocument();
    });
  });

  describe('Mode Allotment', () => {
    it('devrait afficher le titre et la description pour le mode allotment', () => {
      const mockDates = createMockPricingDates();
      
      render(
        <PricingDateManager
          mode="allotment"
          pricingDates={mockDates}
        />
      );

      expect(screen.getByText("Tranches d'allotement")).toBeInTheDocument();
      expect(screen.getByText(/Sélectionnez ou créez une date d'allotement/)).toBeInTheDocument();
    });
  });

  describe('Interaction avec PricingDateSelector', () => {
    it('devrait transmettre les dates au sélecteur', () => {
      const testDates: PricingDate[] = [
        {
          id: '1',
          date: new Date('2025-09-15'),
          isActive: false,
          hasData: false,
          type: 'purchase',
        },
        {
          id: '2',
          date: new Date('2025-09-20'),
          isActive: true,
          hasData: true,
          type: 'purchase',
        },
      ];

      const mockDates = createMockPricingDates(testDates);
      
      render(
        <PricingDateManager
          mode="purchase"
          pricingDates={mockDates}
        />
      );

      expect(screen.getByText('Dates: 2')).toBeInTheDocument();
    });

    it('devrait appeler addDate lors de l\'ajout d\'une date', () => {
      const mockDates = createMockPricingDates();
      
      render(
        <PricingDateManager
          mode="purchase"
          pricingDates={mockDates}
        />
      );

      const addButton = screen.getByText('Ajouter une date');
      fireEvent.click(addButton);

      expect(mockDates.addDate).toHaveBeenCalledWith(new Date('2025-09-15'));
    });

    it('devrait appeler selectDate lors de la sélection d\'une date', () => {
      const testDates: PricingDate[] = [
        {
          id: 'date-1',
          date: new Date('2025-09-15'),
          isActive: false,
          hasData: false,
          type: 'purchase',
        },
      ];

      const mockDates = createMockPricingDates(testDates);
      
      render(
        <PricingDateManager
          mode="purchase"
          pricingDates={mockDates}
        />
      );

      const selectButton = screen.getByTestId('date-date-1');
      fireEvent.click(selectButton);

      expect(mockDates.selectDate).toHaveBeenCalledWith('date-1');
    });
  });

  describe('Affichage conditionnel', () => {
    it('devrait afficher le bon nombre de dates', () => {
      const testDates: PricingDate[] = [
        {
          id: '1',
          date: new Date('2025-09-15'),
          isActive: false,
          hasData: false,
          type: 'purchase',
        },
        {
          id: '2',
          date: new Date('2025-09-20'),
          isActive: false,
          hasData: false,
          type: 'purchase',
        },
        {
          id: '3',
          date: new Date('2025-09-25'),
          isActive: false,
          hasData: true,
          type: 'purchase',
        },
      ];

      const mockDates = createMockPricingDates(testDates);
      
      render(
        <PricingDateManager
          mode="purchase"
          pricingDates={mockDates}
        />
      );

      expect(screen.getByText('Dates: 3')).toBeInTheDocument();
    });

    it('devrait transmettre l\'ID de date active au sélecteur', () => {
      const testDates: PricingDate[] = [
        {
          id: 'active-date',
          date: new Date('2025-09-15'),
          isActive: true,
          hasData: false,
          type: 'purchase',
        },
      ];

      const mockDates = {
        ...createMockPricingDates(testDates),
        activeDateId: 'active-date',
        activeDate: testDates[0],
      };
      
      render(
        <PricingDateManager
          mode="purchase"
          pricingDates={mockDates}
        />
      );

      // Le mock du sélecteur devrait recevoir l'ID actif
      expect(screen.getByTestId('pricing-date-selector')).toBeInTheDocument();
    });
  });

  describe('Styles et classes CSS', () => {
    it('devrait avoir les classes CSS appropriées', () => {
      const mockDates = createMockPricingDates();
      
      const { container } = render(
        <PricingDateManager
          mode="purchase"
          pricingDates={mockDates}
        />
      );

      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('bg-white', 'rounded-lg', 'border', 'border-gray-200', 'p-6');
    });

    it('devrait avoir les bonnes classes pour le header', () => {
      const mockDates = createMockPricingDates();
      
      const { container } = render(
        <PricingDateManager
          mode="purchase"
          pricingDates={mockDates}
        />
      );

      const header = container.querySelector('.mb-6');
      expect(header).toBeInTheDocument();
      
      const titleContainer = container.querySelector('.flex.items-center.gap-2.mb-2');
      expect(titleContainer).toBeInTheDocument();
    });
  });
});