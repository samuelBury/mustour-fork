import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting seed...");

  // 1. Créer ou récupérer une subscription (nécessaire pour l'utilisateur)
  console.log("📦 Creating/updating subscription...");

  // D'abord, vérifier si la subscription existe
  let subscription = await prisma.subscription.findFirst({
    where: {
      planTitle: "Premium",
      timeline: "MONTHLY",
    },
  });

  if (!subscription) {
    subscription = await prisma.subscription.create({
      data: {
        planTitle: "Premium",
        price: 99.99,
        timeline: "MONTHLY",
        description: "Plan premium avec toutes les fonctionnalités",
        features: {
          create: [
            { label: "Vols illimités" },
            { label: "Autocars illimités" },
            { label: "Hébergements illimités" },
            { label: "Support prioritaire" },
          ],
        },
        products: {
          create: [
            { name: "flights", quota: 1000 },
            { name: "autocars", quota: 1000 },
            { name: "hostings", quota: 1000 },
          ],
        },
      },
    });
  }

  // 2. Créer ou récupérer une organisation
  console.log("🏢 Creating/updating organization...");
  let organization = await prisma.organization.findFirst({
    where: {
      name: "Mustour Voyages",
    },
  });

  if (!organization) {
    organization = await prisma.organization.create({
      data: {
        name: "Mustour Voyages",
      },
    });
  }

  // 3. Créer ou mettre à jour les AppFeatures (permissions disponibles)
  console.log("🔐 Creating/updating app features...");
  const appFeatures = [
    {
      key: "CREATE_HOSTING",
      name: "Création d'un hébergement",
      description: "Permet de créer un nouvel hébergement",
    },
    {
      key: "CREATE_CLIENT",
      name: "Création d'une fiche client",
      description: "Permet de créer une nouvelle fiche client",
    },
    {
      key: "CREATE_COMPANY",
      name: "Création d'une fiche société",
      description: "Permet de créer une nouvelle fiche société",
    },
    {
      key: "CREATE_SUPPLIER",
      name: "Création d'une fiche fournisseur",
      description: "Permet de créer une nouvelle fiche fournisseur",
    },
    {
      key: "CREATE_FLIGHT",
      name: "Création d'un vol",
      description: "Permet de créer un nouveau vol",
    },
    {
      key: "AGENCY_FLIGHT_ACCESS",
      name: "Accès aux vols de l'agence",
      description: "Permet de consulter les vols de l'agence",
    },
    {
      key: "CREATE_AUTO_CAR",
      name: "Création d'un autocar",
      description: "Permet de créer un nouvel autocar",
    },
    {
      key: "CREATE_TRIP",
      name: "Création d'un voyage",
      description: "Permet de créer un nouveau voyage",
    },
  ];

  const createdFeatures = await Promise.all(
    appFeatures.map((feature) =>
      prisma.appFeature.upsert({
        where: { key: feature.key },
        update: {
          name: feature.name,
          description: feature.description,
        },
        create: feature,
      })
    )
  );

  // 4. Créer ou mettre à jour un utilisateur
  console.log("👤 Creating/updating user...");
  const passwordHash = await bcrypt.hash("azerty123", 10);
  const user = await prisma.user.upsert({
    where: { email: "meirankri@gmail.com" },
    update: {
      name: "Meirankri",
      passwordHash,
      isEmailVerified: true,
      role: "ADMIN",
      organizationId: organization.id,
      subscriptionId: subscription.id,
    },
    create: {
      email: "meirankri@gmail.com",
      name: "Meirankri",
      passwordHash,
      isEmailVerified: true,
      role: "ADMIN",
      organizationId: organization.id,
      subscriptionId: subscription.id,
      subscriptionDate: new Date(),
    },
  });

  // 5. Assigner toutes les permissions à l'utilisateur (uniquement si elles n'existent pas)
  console.log("✅ Assigning all permissions to user...");
  await Promise.all(
    createdFeatures.map(async (feature) => {
      const existingUserFeature = await prisma.userFeature.findUnique({
        where: {
          userId_featureId: {
            userId: user.id,
            featureId: feature.id,
          },
        },
      });

      if (!existingUserFeature) {
        await prisma.userFeature.create({
          data: {
            userId: user.id,
            featureId: feature.id,
          },
        });
      }
    })
  );

  // 6. Créer ou récupérer des Settings pour l'organisation
  console.log("⚙️ Creating/updating settings...");
  let settings = await prisma.settings.findFirst({
    where: {
      organizationId: organization.id,
      key: "general",
    },
  });

  if (!settings) {
    settings = await prisma.settings.create({
      data: {
        organizationId: organization.id,
        key: "general",
        reference: {
          create: {
            prefix: "MT",
            fetishNumber: 1,
            startNumber: 1000,
            currentYear: true,
          },
        },
      },
    });
  }

  // 7. Créer ou récupérer des types d'âge
  console.log("👶 Creating/updating age types...");

  let ageTypeAdult = await prisma.ageType.findFirst({
    where: {
      organizationId: organization.id,
      baseType: "ADULT",
    },
  });

  if (!ageTypeAdult) {
    ageTypeAdult = await prisma.ageType.create({
      data: {
        baseType: "ADULT",
        label: "Adulte",
        minAge: 18,
        maxAge: 99,
        ageUnit: "YEARS",
        includeAgeRange: true,
        isActive: true,
        isGlobalForFlights: true,
        isGlobalForHostings: true,
        organizationId: organization.id,
      },
    });
  }

  let ageTypeChild = await prisma.ageType.findFirst({
    where: {
      organizationId: organization.id,
      baseType: "CHILD",
    },
  });

  if (!ageTypeChild) {
    ageTypeChild = await prisma.ageType.create({
      data: {
        baseType: "CHILD",
        label: "Enfant",
        minAge: 2,
        maxAge: 17,
        ageUnit: "YEARS",
        includeAgeRange: true,
        isActive: true,
        isGlobalForFlights: true,
        isGlobalForHostings: true,
        organizationId: organization.id,
      },
    });
  }

  let ageTypeInfant = await prisma.ageType.findFirst({
    where: {
      organizationId: organization.id,
      baseType: "INFANT",
    },
  });

  if (!ageTypeInfant) {
    ageTypeInfant = await prisma.ageType.create({
      data: {
        baseType: "INFANT",
        label: "Bébé",
        minAge: 0,
        maxAge: 23,
        ageUnit: "MONTHS",
        includeAgeRange: true,
        isActive: true,
        isGlobalForFlights: true,
        isGlobalForHostings: true,
        organizationId: organization.id,
      },
    });
  }

  // 8. Créer ou mettre à jour un vol
  console.log("✈️ Creating/updating flight...");

  // D'abord supprimer les données liées si le vol existe
  const existingFlight = await prisma.flight.findUnique({
    where: { reference: "FL-PAR-DXB-001" },
  });

  if (existingFlight) {
    // Supprimer les relations avant de mettre à jour
    await prisma.flightAgencySeat.deleteMany({
      where: { flightId: existingFlight.id },
    });
    await prisma.seatPurchase.deleteMany({
      where: { flightId: existingFlight.id },
    });
    await prisma.flightAgency.deleteMany({
      where: { flightId: existingFlight.id },
    });
    await prisma.flightAgeType.deleteMany({
      where: { flightId: existingFlight.id },
    });
    await prisma.flightClass.deleteMany({
      where: { flightId: existingFlight.id },
    });
    await prisma.flightOption.deleteMany({
      where: { flightId: existingFlight.id },
    });
  }

  const flight = await prisma.flight.upsert({
    where: { reference: "FL-PAR-DXB-001" },
    update: {
      departureCountry: "France",
      departureCity: "Paris",
      departureLocation: "Aéroport Charles de Gaulle",
      departureLocationIATA: "CDG",
      departureTerminal: "2E",
      departureDate: new Date("2025-12-15T10:00:00"),
      departureTime: "10:00",
      departureGateTime: "08:30",
      departureGatePlace: "E45",
      arrivalCountry: "Émirats Arabes Unis",
      arrivalCity: "Dubai",
      arrivalLocation: "Aéroport International de Dubai",
      arrivalLocationIATA: "DXB",
      arrivalTerminal: "3",
      arrivalDate: new Date("2025-12-15T19:00:00"),
      arrivalTime: "19:00",
      arrivalLandingTime: "18:45",
      transportNumber: "EK076",
      transportCompany: "Emirates",
      transportType: "Boeing 777-300ER",
      transportMode: "FLIGHT",
      totalSeats: 350,
    },
    create: {
      reference: "FL-PAR-DXB-001",
      departureCountry: "France",
      departureCity: "Paris",
      departureLocation: "Aéroport Charles de Gaulle",
      departureLocationIATA: "CDG",
      departureTerminal: "2E",
      departureDate: new Date("2025-12-15T10:00:00"),
      departureTime: "10:00",
      departureGateTime: "08:30",
      departureGatePlace: "E45",
      arrivalCountry: "Émirats Arabes Unis",
      arrivalCity: "Dubai",
      arrivalLocation: "Aéroport International de Dubai",
      arrivalLocationIATA: "DXB",
      arrivalTerminal: "3",
      arrivalDate: new Date("2025-12-15T19:00:00"),
      arrivalTime: "19:00",
      arrivalLandingTime: "18:45",
      transportNumber: "EK076",
      transportCompany: "Emirates",
      transportType: "Boeing 777-300ER",
      transportMode: "FLIGHT",
      totalSeats: 350,
      organizationId: organization.id,
      // Créer des types d'âge pour ce vol
      ageTypes: {
        create: [
          {
            ageTypeId: ageTypeAdult.id,
            order: 1,
            isActive: true,
          },
          {
            ageTypeId: ageTypeChild.id,
            order: 2,
            isActive: true,
          },
          {
            ageTypeId: ageTypeInfant.id,
            order: 3,
            isActive: true,
          },
        ],
      },
      // Créer des classes
      transportClasses: {
        create: [
          {
            name: "Économique",
            availableSeats: 250,
            price: 650.0,
            baggageWeight: 23.0,
          },
          {
            name: "Business",
            availableSeats: 80,
            price: 2500.0,
            baggageWeight: 32.0,
          },
          {
            name: "Première",
            availableSeats: 20,
            price: 5000.0,
            baggageWeight: 40.0,
          },
        ],
      },
      // Créer des options
      transportOptions: {
        create: [
          {
            type: "Repas",
            details: "Repas chaud inclus",
          },
          {
            type: "Divertissement",
            details: "Système de divertissement ICE avec plus de 4500 chaînes",
          },
          {
            type: "Wi-Fi",
            details: "Wi-Fi disponible à bord",
          },
        ],
      },
    },
  });

  // Créer ou mettre à jour une agence pour le vol
  console.log("🏛️ Creating/updating flight agency...");
  const flightAgency = await prisma.flightAgency.create({
    data: {
      flightId: flight.id,
      agencyName: "Mustour Voyages",
      responsibleName: "Admin Mustour",
      responsibleRole: "Directeur",
      organizationId: organization.id,
      userId: user.id,
      totalSeats: 100,
      hasAccess: true,
    },
  });

  // Créer des achats de sièges (SeatPurchase)
  console.log("💺 Creating seat purchases...");
  const seatPurchase = await prisma.seatPurchase.create({
    data: {
      flightId: flight.id,
      seatClass: "Économique",
      category: "Standard",
      basePrice: 550.0,
      tax: 100.0,
      quantity: 50,
      date: new Date("2025-12-15"),
      currency: "EUR",
      ageTypeId: ageTypeAdult.id,
      isAllAges: false,
    },
  });

  // Créer des sièges d'agence (allocation)
  console.log("🎫 Creating flight agency seats...");
  await prisma.flightAgencySeat.create({
    data: {
      flightId: flight.id,
      flightAgencyId: flightAgency.id,
      seatPurchaseId: seatPurchase.id,
      seatClass: "Économique",
      category: "Standard",
      basePrice: 550.0,
      tax: 100.0,
      sellingPrice: 750.0,
      quantityBase: 50,
      quantityMax: 50,
      date: new Date("2025-12-15"),
      currency: "EUR",
      allocationType: "ALLOTMENT",
      ageTypeId: ageTypeAdult.id,
      isAllAges: false,
    },
  });

  // 9. Créer un autocar (dans la table Flight avec transportMode = AUTOCAR)
  console.log("🚌 Creating/updating autocar...");

  // D'abord supprimer les données liées si l'autocar existe
  const existingAutocar = await prisma.flight.findUnique({
    where: { reference: "AC-PAR-VER-001" },
  });

  if (existingAutocar) {
    // Supprimer les relations avant de mettre à jour
    await prisma.flightAgencySeat.deleteMany({
      where: { flightId: existingAutocar.id },
    });
    await prisma.seatPurchase.deleteMany({
      where: { flightId: existingAutocar.id },
    });
    await prisma.flightAgency.deleteMany({
      where: { flightId: existingAutocar.id },
    });
    await prisma.flightAgeType.deleteMany({
      where: { flightId: existingAutocar.id },
    });
    await prisma.flightClass.deleteMany({
      where: { flightId: existingAutocar.id },
    });
    await prisma.flightOption.deleteMany({
      where: { flightId: existingAutocar.id },
    });
  }

  const autocar = await prisma.flight.upsert({
    where: { reference: "AC-PAR-VER-001" },
    update: {
      departureCountry: "France",
      departureCity: "Paris",
      departureLocation: "Gare Routière Gallieni",
      departureDate: new Date("2025-12-15T08:00:00"),
      departureTime: "08:00",
      departureGateTime: "07:30",
      arrivalCountry: "France",
      arrivalCity: "Versailles",
      arrivalLocation: "Place d'Armes",
      arrivalDate: new Date("2025-12-15T09:30:00"),
      arrivalTime: "09:30",
      transportNumber: "AC001",
      transportCompany: "Transports Mustour",
      transportType: "Grand Tourisme",
      transportMode: "AUTOCAR",
      driverName: "Jean Dupont",
      driverPhone: "+33 6 12 34 56 78",
      prestationType: "Transfert Aéroport",
      totalSeats: 55,
    },
    create: {
      reference: "AC-PAR-VER-001",
      departureCountry: "France",
      departureCity: "Paris",
      departureLocation: "Gare Routière Gallieni",
      departureDate: new Date("2025-12-15T08:00:00"),
      departureTime: "08:00",
      departureGateTime: "07:30",
      arrivalCountry: "France",
      arrivalCity: "Versailles",
      arrivalLocation: "Place d'Armes",
      arrivalDate: new Date("2025-12-15T09:30:00"),
      arrivalTime: "09:30",
      transportNumber: "AC001",
      transportCompany: "Transports Mustour",
      transportType: "Grand Tourisme",
      transportMode: "AUTOCAR",
      driverName: "Jean Dupont",
      driverPhone: "+33 6 12 34 56 78",
      prestationType: "Transfert Aéroport",
      totalSeats: 55,
      organizationId: organization.id,
      // Créer des classes
      transportClasses: {
        create: [
          {
            name: "Standard",
            availableSeats: 55,
            price: 25.0,
            baggageWeight: 20.0,
          },
        ],
      },
      // Créer des options
      transportOptions: {
        create: [
          {
            type: "Climatisation",
            details: "Climatisation réversible",
          },
          {
            type: "Wi-Fi",
            details: "Wi-Fi gratuit à bord",
          },
          {
            type: "Toilettes",
            details: "Toilettes à bord",
          },
        ],
      },
    },
  });

  // Créer ou mettre à jour une agence pour l'autocar
  console.log("🏛️ Creating/updating autocar agency...");
  const autocarAgency = await prisma.flightAgency.create({
    data: {
      flightId: autocar.id,
      agencyName: "Mustour Voyages Autocar",
      responsibleName: "Admin Mustour",
      responsibleRole: "Directeur",
      organizationId: organization.id,
      userId: user.id,
      totalSeats: 40,
      hasAccess: true,
    },
  });

  // 10. Créer ou récupérer un hôtel
  console.log("🏨 Creating/updating hotel...");

  let hosting = await prisma.hosting.findFirst({
    where: {
      title: "Burj Al Arab",
      address: "Jumeirah Street",
      city: "Dubai",
      country: "Émirats Arabes Unis",
      organizationId: organization.id,
    },
  });

  if (!hosting) {
    hosting = await prisma.hosting.create({
      data: {
        title: "Burj Al Arab",
        address: "Jumeirah Street",
        city: "Dubai",
        region: "Dubai",
        country: "Émirats Arabes Unis",
        postalCode: "00000",
        email: "reservations@burjalarab.com",
        phone1: "+971 4 301 7777",
        website: "https://www.jumeirah.com/en/stay/dubai/burj-al-arab-jumeirah",
        company: "Jumeirah Group",
        contact: "Reception",
        typeOfPlace: "Hotel",
        hostingType: "HOTEL",
        stars: 5,
        latitude: 25.141273,
        longitude: 55.185318,
        parking: true,
        organizationId: organization.id,
      // Informations générales
      generalInfos: {
        create: {
          numberOfRooms: 202,
          numberOfBeds: 400,
          numberOfMaxPeople: 600,
          numberOfBabyBeds: 50,
        },
      },
      // Distances
      distances: {
        create: [
          {
            place: "Aéroport International de Dubai",
            distance: "25",
            hours: "0",
            minutes: "30",
            lat: 25.252778,
            lng: 55.364444,
          },
          {
            place: "Burj Khalifa",
            distance: "15",
            hours: "0",
            minutes: "20",
            lat: 25.197197,
            lng: 55.274376,
          },
        ],
      },
      // Informations diverses
      variousInfos: {
        create: [
          {
            key: "check_in",
            value: "15:00",
          },
          {
            key: "check_out",
            value: "12:00",
          },
          {
            key: "languages",
            value: "Anglais, Arabe, Français",
          },
        ],
      },
      // Types d'âge pour l'hébergement
      ageTypes: {
        create: [
          {
            ageTypeId: ageTypeAdult.id,
            order: 1,
            isActive: true,
          },
          {
            ageTypeId: ageTypeChild.id,
            order: 2,
            isActive: true,
          },
        ],
      },
    },
    });
  }

  // Créer ou récupérer un type de chambre
  console.log("🛏️ Creating/updating room type...");

  let roomType = await prisma.roomType.findFirst({
    where: {
      hostingId: hosting.id,
      name: "Suite Deluxe",
    },
  });

  if (!roomType) {
    roomType = await prisma.roomType.create({
      data: {
      name: "Suite Deluxe",
      type: "Suite",
      size: 170,
      maxOccupancy: 3,
      adults: 2,
      children: 1,
      infants: 1,
      arrivalTime: "15:00",
      departureTime: "12:00",
      minStay: 1,
      maxStay: 30,
      description: "Suite luxueuse avec vue sur la mer",
      price: 1500.0,
      capacity: 3,
      totalRooms: 50,
      numberOfRoomsAllocated: 20,
      babyBed: true,
      hostingId: hosting.id,
      // Lits réguliers
      regularBeds: {
        create: [
          {
            bedType: "King Size",
            bedCount: 1,
            adultCount: 2,
            childCount: 0,
          },
          {
            bedType: "Simple",
            bedCount: 1,
            adultCount: 0,
            childCount: 1,
          },
        ],
      },
      // Lits supplémentaires
      extraBeds: {
        create: [
          {
            bedType: "Lit bébé",
            bedCount: 1,
            adultCount: 0,
            childCount: 0,
          },
        ],
      },
      // Photos
      photos: {
        create: [
          {
            fileUrl: "https://example.com/room1.jpg",
            description: "Vue de la chambre",
          },
        ],
      },
      // Équipements
      equipmentOptions: {
        create: [
          { name: "Climatisation", value: true },
          { name: "TV LCD", value: true },
          { name: "Mini-bar", value: true },
          { name: "Coffre-fort", value: true },
          { name: "Wi-Fi gratuit", value: true },
        ],
      },
      // Options
      options: {
        create: [
          { label: "Vue sur mer" },
          { label: "Balcon" },
          { label: "Salle de bain en marbre" },
        ],
      },
      // Équipements de fourniture
      supplyEquipment: {
        create: [
          { label: "Peignoirs" },
          { label: "Pantoufles" },
          { label: "Produits de toilette de luxe" },
        ],
      },
    },
    });
  }

  // Créer ou récupérer une période de tarification
  console.log("💰 Creating/updating pricing period...");

  let pricingPeriod = await prisma.pricingPeriod.findFirst({
    where: {
      hostingId: hosting.id,
      name: "Haute Saison - Hiver 2025",
    },
  });

  if (!pricingPeriod) {
    pricingPeriod = await prisma.pricingPeriod.create({
      data: {
      name: "Haute Saison - Hiver 2025",
      startDate: new Date("2025-12-01"),
      endDate: new Date("2026-03-31"),
      currency: "EUR",
      minStay: 2,
      maxStay: 14,
      restorationType: "Demi-pension",
      hostingId: hosting.id,
      // Sous-périodes
      subPeriods: {
        create: [
          {
            startDate: new Date("2025-12-01"),
            endDate: new Date("2025-12-20"),
            periodType: "Semaine",
          },
          {
            startDate: new Date("2025-12-21"),
            endDate: new Date("2026-01-05"),
            periodType: "Fêtes de fin d'année",
          },
          {
            startDate: new Date("2026-01-06"),
            endDate: new Date("2026-03-31"),
            periodType: "Hiver",
          },
        ],
      },
    },
    });
  }

  // Créer ou récupérer une combinaison d'âge
  console.log("👨‍👩‍👧 Creating/updating age type combination...");

  let ageTypeCombination = await prisma.ageTypeCombination.findFirst({
    where: {
      hostingId: hosting.id,
      name: "2 Adultes + 1 Enfant",
    },
  });

  if (!ageTypeCombination) {
    ageTypeCombination = await prisma.ageTypeCombination.create({
      data: {
      name: "2 Adultes + 1 Enfant",
      hostingId: hosting.id,
      organizationId: organization.id,
      isActive: true,
      // Types d'âge dans la combinaison
      ageTypes: {
        create: [
          {
            ageTypeId: ageTypeAdult.id,
            count: 2,
          },
          {
            ageTypeId: ageTypeChild.id,
            count: 1,
          },
        ],
      },
      // Types de chambre compatibles
      roomTypes: {
        create: [
          {
            roomTypeId: roomType.id,
          },
        ],
      },
    },
    });
  }

  // Créer des disponibilités de chambres (seulement si elles n'existent pas déjà)
  console.log("📅 Creating/updating room availability...");
  const subPeriods = await prisma.pricingSubPeriod.findMany({
    where: { pricingPeriodId: pricingPeriod.id },
  });

  for (const subPeriod of subPeriods) {
    const existingAvailability = await prisma.roomAvailability.findFirst({
      where: {
        periodId: pricingPeriod.id,
        subPeriodId: subPeriod.id,
        roomTypeId: roomType.id,
        pricingType: "SALE",
        pricingDateId: null,
      },
    });

    if (!existingAvailability) {
      await prisma.roomAvailability.create({
        data: {
          periodId: pricingPeriod.id,
          subPeriodId: subPeriod.id,
          roomTypeId: roomType.id,
          quantity: 15,
          pricingType: "SALE",
        },
      });
    }
  }

  // Créer des prix de chambres
  console.log("💵 Creating/updating room prices...");
  for (const subPeriod of subPeriods) {
    const existingPrice = await prisma.roomPrice.findFirst({
      where: {
        roomTypeId: roomType.id,
        periodId: pricingPeriod.id,
        subPeriodId: subPeriod.id,
        pricingDateId: null,
        ageTypeCombinationId: ageTypeCombination.id,
        allotmentRoomAvailableId: null,
        ageTypeId: ageTypeAdult.id,
        position: 1,
        pricingType: "SALE",
      },
    });

    if (!existingPrice) {
      await prisma.roomPrice.create({
        data: {
          roomTypeId: roomType.id,
          periodId: pricingPeriod.id,
          subPeriodId: subPeriod.id,
          ageTypeCombinationId: ageTypeCombination.id,
          ageTypeId: ageTypeAdult.id,
          position: 1,
          purchasePrice: 1200.0,
          sellingPrice: 1500.0,
          price: 1500.0,
          pricingType: "SALE",
        },
      });
    }
  }

  // Créer ou mettre à jour des types de repas
  console.log("🍽️ Creating/updating meal types...");
  const mealTypes = await Promise.all([
    prisma.mealType.upsert({
      where: { name: "Petit-déjeuner" },
      update: {},
      create: { name: "Petit-déjeuner" },
    }),
    prisma.mealType.upsert({
      where: { name: "Déjeuner" },
      update: {},
      create: { name: "Déjeuner" },
    }),
    prisma.mealType.upsert({
      where: { name: "Dîner" },
      update: {},
      create: { name: "Dîner" },
    }),
  ]);

  // Créer ou récupérer des restaurants
  console.log("🍴 Creating/updating restaurants...");
  const existingRestaurant = await prisma.restaurant.findFirst({
    where: {
      hostingId: hosting.id,
      name: "Al Mahara",
    },
  });

  if (!existingRestaurant) {
    await prisma.restaurant.create({
      data: {
        name: "Al Mahara",
        description: "Restaurant sous-marin avec vue sur l'aquarium",
        numberOfRooms: "1",
        numberOfPersons: "100",
        hostingId: hosting.id,
        rooms: {
          create: [
            {
              name: "Salle principale",
            },
          ],
        },
      },
    });
  }

  // Créer ou récupérer des activités
  console.log("🎯 Creating/updating activities...");
  const existingActivity = await prisma.activity.findFirst({
    where: {
      hostingId: hosting.id,
      name: "Visite du Burj Khalifa",
      category: "Visite culturelle",
    },
  });

  if (!existingActivity) {
    await prisma.activity.create({
      data: {
        name: "Visite du Burj Khalifa",
        description: "Visite de la plus haute tour du monde",
        category: "Visite culturelle",
        latitude: 25.197197,
        longitude: 55.274376,
        distanceKm: "15",
        durationMinutes: "120",
        hostingId: hosting.id,
      },
    });
  }

  // Créer ou récupérer un bâtiment
  console.log("🏗️ Creating/updating building...");
  const existingBuilding = await prisma.building.findFirst({
    where: {
      hostingId: hosting.id,
      buildingNumber: 1,
    },
  });

  if (!existingBuilding) {
    await prisma.building.create({
      data: {
        type: "Principal",
        name: "Tour Principale",
        buildingNumber: 1,
        totalRooms: 202,
        floorsCount: 56,
        hostingId: hosting.id,
        buildingRoomTypes: {
          create: [
            {
              roomTypeId: roomType.id,
              numberOfRoomsAllocated: 50,
            },
          ],
        },
      },
    });
  }

  console.log("✅ Seed completed successfully!");
  console.log("\n📊 Summary:");
  console.log(`- Organization: ${organization.name}`);
  console.log(`- User: ${user.email} (password: azerty123)`);
  console.log(`- User Permissions: ${createdFeatures.length} features assigned`);
  console.log(`  - ${createdFeatures.map((f) => f.name).join("\n  - ")}`);
  console.log(
    `- Flight: ${flight.reference} (${flight.departureCity} → ${flight.arrivalCity})`
  );
  console.log(
    `- Autocar: ${autocar.reference} (${autocar.departureCity} → ${autocar.arrivalCity})`
  );
  console.log(
    `- Hotel: ${hosting.title} (${hosting.city}, ${hosting.country})`
  );
}

main()
  .catch((e) => {
    console.error("❌ Error during seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
