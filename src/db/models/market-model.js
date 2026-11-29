'use strict';

function createMarketModelArtifacts({ mongoose, spatialStateSchema }) {
  const stationPlacementSchema = new mongoose.Schema(
    {
      kind: {
        type: String,
        enum: ['body-orbit', 'stellar-orbit', 'lagrange-region', 'deep-space'],
        required: true,
      },
      primaryBodyId: {
        type: String,
        default: undefined,
      },
      secondaryBodyId: {
        type: String,
        default: undefined,
      },
      region: {
        type: String,
        enum: ['L1', 'L2', 'L3', 'L4', 'L5'],
        default: undefined,
      },
      activation: {
        type: String,
        enum: ['metadata-only', 'active'],
        required: true,
      },
      stationKeeping: {
        type: Boolean,
        required: true,
      },
      provenance: {
        type: String,
        required: true,
      },
      reason: {
        type: String,
        required: true,
      },
    },
    { _id: false }
  );

  const marketInventoryEntrySchema = new mongoose.Schema(
    {
      itemId: {
        type: String,
        required: true,
        index: true,
      },
      stock: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      maxStock: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      restockPerInterval: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      marketCanBuy: {
        type: Boolean,
        required: true,
        default: true,
      },
      marketCanSell: {
        type: Boolean,
        required: true,
        default: true,
      },
    },
    { _id: false }
  );

  const marketLedgerEntrySchema = new mongoose.Schema(
    {
      transactionId: {
        type: String,
        required: true,
        index: true,
      },
      requestId: {
        type: String,
        default: null,
        index: true,
      },
      characterId: {
        type: String,
        required: true,
        index: true,
      },
      itemId: {
        type: String,
        required: true,
        index: true,
      },
      direction: {
        type: String,
        enum: ['buy', 'sell', 'reversal'],
        required: true,
      },
      quantity: {
        type: Number,
        required: true,
        min: 1,
      },
      unitPrice: {
        type: Number,
        required: true,
        min: 1,
      },
      totalPrice: {
        type: Number,
        required: true,
        min: 1,
      },
      timestamp: {
        type: String,
        required: true,
        index: true,
      },
      reversalOfTransactionId: {
        type: String,
        default: null,
      },
    },
    { _id: false }
  );

  const marketShipListingStarterInventoryEntrySchema = new mongoose.Schema(
    {
      itemType: {
        type: String,
        required: true,
      },
      displayName: {
        type: String,
        required: true,
      },
      tier: {
        type: Number,
        min: 1,
        default: undefined,
      },
      quantity: {
        type: Number,
        required: true,
        min: 1,
        default: 1,
      },
      launchable: {
        type: Boolean,
        required: true,
        default: false,
      },
    },
    { _id: false }
  );

  const marketShipListingSchema = new mongoose.Schema(
    {
      listingId: {
        type: String,
        required: true,
      },
      itemId: {
        type: String,
        required: true,
        index: true,
      },
      shipModel: {
        type: String,
        required: true,
      },
      displayName: {
        type: String,
        required: true,
      },
      tier: {
        type: Number,
        required: true,
        min: 1,
        default: 1,
      },
      unitPrice: {
        type: Number,
        required: true,
        min: 1,
      },
      quantityAvailable: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      purchaseTransactionId: { type: String, default: undefined },
      status: {
        type: String,
        enum: ['available', 'sold'],
        required: true,
        default: 'available',
      },
      starterInventory: {
        type: [marketShipListingStarterInventoryEntrySchema],
        default: [],
      },
      createdAt: {
        type: String,
        required: true,
      },
    },
    { _id: false }
  );

  const marketOrbitSchema = new mongoose.Schema(
    {
      anchorBodyId: {
        type: String,
        required: true,
      },
      anchorBodyName: {
        type: String,
        required: true,
      },
      orbitType: {
        type: String,
        enum: ['elliptical', 'circular'],
        required: true,
        default: 'elliptical',
      },
      semiMajorAxisKm: {
        type: Number,
        required: true,
        min: 0,
      },
      eccentricity: {
        type: Number,
        required: true,
        min: 0,
        max: 0.99,
      },
      inclinationDeg: {
        type: Number,
        required: true,
        default: 0,
      },
      longitudeOfAscendingNodeDeg: {
        type: Number,
        required: true,
        default: 0,
      },
      argumentOfPeriapsisDeg: {
        type: Number,
        required: true,
        default: 0,
      },
      meanAnomalyAtEpochDeg: {
        type: Number,
        required: true,
        default: 0,
      },
      orbitalPeriodSec: {
        type: Number,
        required: true,
        min: 1,
      },
      epoch: {
        type: String,
        required: true,
      },
    },
    { _id: false }
  );

  const marketSchema = new mongoose.Schema(
    {
      marketId: {
        type: String,
        required: true,
      },
      solarSystemId: {
        type: String,
        required: true,
        index: true,
      },
      marketName: {
        type: String,
        required: true,
      },
      siteType: {
        type: String,
        enum: ['station', 'surface-settlement', 'free-floating'],
        required: true,
      },
      siteName: {
        type: String,
        required: true,
      },
      spatial: {
        type: spatialStateSchema,
        required: true,
      },
      trajectory: {
        kind: {
          type: String,
          enum: ['static', 'orbital-elements'],
          default: null,
        },
        orbit: {
          type: mongoose.Schema.Types.Mixed,
          default: null,
        },
        _id: false,
      },
      stationPlacement: {
        type: stationPlacementSchema,
        default: undefined,
      },
      provenance: {
        type: new mongoose.Schema(
          {
            origin: { type: String, required: true },
            policyVersion: { type: String, required: true },
          },
          { _id: false }
        ),
        default: undefined,
      },
      isStarterMarket: {
        type: Boolean,
        required: true,
        default: false,
      },
      parentCelestialBodyId: {
        type: String,
        default: null,
        index: true,
      },
      priceMultiplier: {
        type: Number,
        required: true,
        default: 1,
      },
      driftPercentPerHour: {
        type: Number,
        required: true,
        default: 0,
      },
      restockIntervalMinutes: {
        type: Number,
        required: true,
        default: 60,
      },
      lastRestockAt: {
        type: String,
        required: true,
      },
      inventory: {
        type: [marketInventoryEntrySchema],
        default: [],
      },
      ledger: {
        type: [marketLedgerEntrySchema],
        default: [],
      },
      shipListings: {
        type: [marketShipListingSchema],
        default: [],
      },
    },
    {
      collection: 'markets',
    }
  );

  marketSchema.index({ marketId: 1, solarSystemId: 1 }, { unique: true });

  const Market = mongoose.model('Market', marketSchema);

  return {
    Market,
    marketSchema,
    marketInventoryEntrySchema,
    marketLedgerEntrySchema,
    marketOrbitSchema,
    stationPlacementSchema,
  };
}

module.exports = {
  createMarketModelArtifacts,
};
