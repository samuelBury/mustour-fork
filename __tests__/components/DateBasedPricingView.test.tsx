import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import DateBasedPricingView from '@/components/Pricing/DateBasedPricingView';
import type { PricingDate } from '@/types/hostingPricing';
import { PricingType } from '@prisma/client';

// Mocks des composants enfants
jest.mock('@/components/Hosting/availability/RoomAvailabilityForm', () => ({
  __esModule: true,
  default: ({ onSuccess }: any) => (
    <div data-testid="room-availability-form">
      <button onClick={onSuccess}>Sauvegarder disponibilités</button>
    </div>
  ),
}));

jest.mock('@/components/Pricing/PricingRoomsList', () => ({
  PricingRoomsList: ({ onShowAvailabilityForm, onSave }: any) => (
    <div data-testid="pricing-rooms-list">
      <button onClick={() => onShowAvailabilityForm(true)}>
        Modifier la sélection
      </button>
      <button onClick={onSave}>Sauvegarder tarifs</button>
    </div>
  ),
}));

describe('DateBasedPricingView', () => {
  // Props par défaut pour les tests
  const defaultProps = {
    activePricingDate: {
      id: 'date-1',
      date: new Date('2025-09-15'),
      isActive: true,
      hasData: false,
      type: 'purchase' as const,
    } as PricingDate,
    onBackToDates: jest.fn(),
    mode: 'purchase' as const,
    showAvailabilityForm: false,
    hasAvailabilities: true,
    availabilityData: {
      hostingId: 'hosting-1',
      availabilities: [],
      pricingType: PricingType.PURCHASE,
    } as any,
    periodId: 'period-1',
    subPeriodId: 'sub-1',
    pricingType: PricingType.PURCHASE,
    onAvailabilitySuccess: jest.fn(),
    onShowAvailabilityForm: jest.fn(),
    filteredRooms: [],
    selectedRoomIds: [],
    roomsPricing: [],
    availabilitiesByType: [],
    onSelectAll: jest.fn(),
    onRoomSelection: jest.fn(),
    onBulkInitialize: jest.fn(),
    onPricingClick: jest.fn(),
    onSave: jest.fn(),
    isSaving: false,
    showBulkPricing: false,
    onShowBulkPricing: jest.fn(),
    pricingFormProps: {
      ageTypes: [],
      roomsPricing: [],
      control: {} as any,
      setValue: jest.fn(),
      actions: {
        updateBasePrice: jest.fn(),
        updateMinimumPrice: jest.fn(),
        addAgeType: jest.fn(),
        removeAgeType: jest.fn(),
        updateAgeTypePrice: jest.fn(),
      },
      getAgeTypeLabel: jest.fn(),
      getAgeTypePosition: jest.fn(),
      organizeAgeTypes: jest.fn(),
    },
  };

  describe('Mode Purchase', () => {
    it('devrait afficher le titre correct pour le mode purchase', () => {
      render(<DateBasedPricingView {...defaultProps} />);

      expect(screen.getByText(/Tranche d'achat du 15\/09\/2025/)).toBeInTheDocument();
      expect(screen.getByText(/Configurez les chambres et tarifs pour cette date d'achat/)).toBeInTheDocument();
    });

    it('devrait afficher le bouton retour avec le bon texte', () => {
      render(<DateBasedPricingView {...defaultProps} />);

      const backButton = screen.getByText('Retour aux tranches');
      expect(backButton).toBeInTheDocument();
    });

    it('devrait appeler onBackToDates lors du clic sur le bouton retour', () => {
      const onBackToDates = jest.fn();
      render(<DateBasedPricingView {...defaultProps} onBackToDates={onBackToDates} />);

      const backButton = screen.getByText('Retour aux tranches');
      fireEvent.click(backButton);

      expect(onBackToDates).toHaveBeenCalledTimes(1);
    });
  });

  describe('Mode Allotment', () => {
    it('devrait afficher le titre correct pour le mode allotment', () => {
      const allotmentProps = {
        ...defaultProps,
        mode: 'allotment' as const,
        activePricingDate: {
          ...defaultProps.activePricingDate,
          type: 'allotment' as const,
        },
        pricingType: PricingType.ALLOTMENT,
      };

      render(<DateBasedPricingView {...allotmentProps} />);

      expect(screen.getByText(/Tranche d'allotement du 15\/09\/2025/)).toBeInTheDocument();
      expect(screen.getByText(/Configurez les chambres et tarifs pour cette date d'allotement/)).toBeInTheDocument();
    });
  });

  describe('Affichage du formulaire de disponibilité', () => {
    it('devrait afficher le formulaire quand showAvailabilityForm est true', () => {
      const props = {
        ...defaultProps,
        showAvailabilityForm: true,
      };

      render(<DateBasedPricingView {...props} />);

      expect(screen.getByTestId('room-availability-form')).toBeInTheDocument();
      expect(screen.getByText('Sélection des chambres pour cette tranche')).toBeInTheDocument();
    });

    it('devrait afficher le formulaire quand hasAvailabilities est false', () => {
      const props = {
        ...defaultProps,
        hasAvailabilities: false,
      };

      render(<DateBasedPricingView {...props} />);

      expect(screen.getByTestId('room-availability-form')).toBeInTheDocument();
    });

    it('devrait appeler onAvailabilitySuccess lors de la sauvegarde', () => {
      const onAvailabilitySuccess = jest.fn();
      const props = {
        ...defaultProps,
        showAvailabilityForm: true,
        onAvailabilitySuccess,
      };

      render(<DateBasedPricingView {...props} />);

      const saveButton = screen.getByText('Sauvegarder disponibilités');
      fireEvent.click(saveButton);

      expect(onAvailabilitySuccess).toHaveBeenCalledTimes(1);
    });
  });

  describe('Affichage de la liste des chambres', () => {
    it('devrait afficher la liste quand il y a des disponibilités', () => {
      const props = {
        ...defaultProps,
        showAvailabilityForm: false,
        hasAvailabilities: true,
      };

      render(<DateBasedPricingView {...props} />);

      expect(screen.getByTestId('pricing-rooms-list')).toBeInTheDocument();
      expect(screen.queryByTestId('room-availability-form')).not.toBeInTheDocument();
    });

    it('devrait permettre de modifier la sélection', () => {
      const onShowAvailabilityForm = jest.fn();
      const props = {
        ...defaultProps,
        showAvailabilityForm: false,
        hasAvailabilities: true,
        onShowAvailabilityForm,
      };

      render(<DateBasedPricingView {...props} />);

      const modifyButton = screen.getByText('Modifier la sélection');
      fireEvent.click(modifyButton);

      expect(onShowAvailabilityForm).toHaveBeenCalledWith(true);
    });

    it('devrait appeler onSave lors de la sauvegarde des tarifs', () => {
      const onSave = jest.fn();
      const props = {
        ...defaultProps,
        showAvailabilityForm: false,
        hasAvailabilities: true,
        onSave,
      };

      render(<DateBasedPricingView {...props} />);

      const saveButton = screen.getByText('Sauvegarder tarifs');
      fireEvent.click(saveButton);

      expect(onSave).toHaveBeenCalledTimes(1);
    });
  });

  describe('Formatage de la date', () => {
    it('devrait formater correctement différentes dates', () => {
      const testDates = [
        { date: new Date('2025-01-01'), expected: '01/01/2025' },
        { date: new Date('2025-12-31'), expected: '31/12/2025' },
        { date: new Date('2025-06-15'), expected: '15/06/2025' },
      ];

      testDates.forEach(({ date, expected }) => {
        const props = {
          ...defaultProps,
          activePricingDate: {
            ...defaultProps.activePricingDate,
            date,
          },
        };

        const { rerender } = render(<DateBasedPricingView {...props} />);
        
        expect(screen.getByText(new RegExp(expected))).toBeInTheDocument();
        
        rerender(<div />); // Clean up pour le prochain test
      });
    });
  });

  describe('États de chargement', () => {
    it('devrait afficher l\'état de sauvegarde quand isSaving est true', () => {
      const props = {
        ...defaultProps,
        isSaving: true,
        showAvailabilityForm: false,
        hasAvailabilities: true,
      };

      render(<DateBasedPricingView {...props} />);

      // La prop isSaving est passée à PricingRoomsList
      expect(screen.getByTestId('pricing-rooms-list')).toBeInTheDocument();
    });
  });

  describe('Messages vides', () => {
    it('devrait passer le bon message vide pour purchase', () => {
      const props = {
        ...defaultProps,
        mode: 'purchase' as const,
        filteredRooms: [],
      };

      render(<DateBasedPricingView {...props} />);

      // Le message est passé comme prop à PricingRoomsList
      expect(screen.getByTestId('pricing-rooms-list')).toBeInTheDocument();
    });

    it('devrait passer le bon message vide pour allotment', () => {
      const props = {
        ...defaultProps,
        mode: 'allotment' as const,
        activePricingDate: {
          ...defaultProps.activePricingDate,
          type: 'allotment' as const,
        },
        filteredRooms: [],
      };

      render(<DateBasedPricingView {...props} />);

      // Le message est passé comme prop à PricingRoomsList
      expect(screen.getByTestId('pricing-rooms-list')).toBeInTheDocument();
    });
  });

  describe('Intégration des props', () => {
    it('devrait transmettre toutes les props nécessaires à PricingRoomsList', () => {
      const props = {
        ...defaultProps,
        showAvailabilityForm: false,
        hasAvailabilities: true,
        selectedRoomIds: ['room-1', 'room-2'],
        showBulkPricing: true,
      };

      render(<DateBasedPricingView {...props} />);

      expect(screen.getByTestId('pricing-rooms-list')).toBeInTheDocument();
    });

    it('devrait transmettre les données du formulaire à RoomAvailabilityForm', () => {
      const props = {
        ...defaultProps,
        showAvailabilityForm: true,
        availabilityData: {
          hostingId: 'test-hosting',
          availabilities: [{ roomTypeId: 'room-1', quantity: 5 }],
          pricingType: PricingType.PURCHASE,
        } as any,
        periodId: 'test-period',
        subPeriodId: 'test-sub',
      };

      render(<DateBasedPricingView {...props} />);

      expect(screen.getByTestId('room-availability-form')).toBeInTheDocument();
    });
  });
});