'use strict';

const { normalizeStationPlacement } = require('../../model/station-placement');

async function validateStationPlacementHosts(CelestialBody, placement, solarSystemId) {
  if (!placement || !CelestialBody) {
    return;
  }
  const expectedSystemId = solarSystemId.trim().toLowerCase();
  const hostIds = [placement.primaryBodyId, placement.secondaryBodyId].filter(Boolean);
  if (
    placement.kind === 'lagrange-region' &&
    placement.primaryBodyId === placement.secondaryBodyId
  ) {
    throw Object.assign(
      new Error('Market stationPlacement Lagrange primary and secondary body IDs must differ'),
      { code: 'MARKET_PLACEMENT_HOST_INVALID' }
    );
  }

  for (const hostId of hostIds) {
    const host = await CelestialBody.findOne({ id: hostId }).lean();
    const hostSystemId = host?.spatial?.solarSystemId?.trim().toLowerCase();
    if (!host || hostSystemId !== expectedSystemId) {
      throw Object.assign(
        new Error(
          `Market stationPlacement host '${hostId}' is missing or not in solar system '${expectedSystemId}'`
        ),
        { code: 'MARKET_PLACEMENT_HOST_INVALID' }
      );
    }
    if (
      placement.kind === 'stellar-orbit' &&
      hostId === placement.primaryBodyId &&
      host.bodyType !== 'star'
    ) {
      throw Object.assign(
        new Error(`Market stationPlacement stellar primary '${hostId}' is not a star`),
        { code: 'MARKET_PLACEMENT_HOST_INVALID' }
      );
    }
  }
}

/**
 * Upsert a market by (marketId, solarSystemId).
 * @param {Object} ctx
 * @param {Object} Market
 * @param {Object} marketData
 * @returns {Promise<Object|null>}
 */
async function upsertMarket(ctx, Market, CelestialBody, marketData) {
  try {
    const marketId = ctx.toNonEmptyString(marketData?.marketId);
    const solarSystemId = ctx.toNonEmptyString(marketData?.solarSystemId);
    if (!marketId || !solarSystemId) {
      return null;
    }

    const writeData = { ...marketData };
    if (Object.prototype.hasOwnProperty.call(writeData, 'stationPlacement')) {
      const placement = normalizeStationPlacement(writeData.stationPlacement, writeData.trajectory);
      if (placement) {
        await validateStationPlacementHosts(CelestialBody, placement, solarSystemId);
        writeData.stationPlacement = placement;
      } else {
        delete writeData.stationPlacement;
      }
    }

    const persisted = await Market.findOneAndUpdate({ marketId, solarSystemId }, writeData, {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
      runValidators: true,
    });

    return persisted ? persisted.toObject() : null;
  } catch (error) {
    ctx.log(`[db-service] Error upserting market: ${error.message}`);
    throw error;
  }
}

async function updateMarketInventory(Market, before, after) {
  if (!Array.isArray(before.inventory) || !Array.isArray(after.inventory) ||
      before.inventory.length !== after.inventory.length) {
    throw new Error('Invalid market inventory update');
  }
  const ids = new Set(before.inventory.map((item) => item.itemId));
  if (ids.size !== before.inventory.length || ids.has('') || ids.has(undefined)) {
    throw new Error('Invalid or duplicate market inventory identity');
  }
  const conditions = [
    { inventory: { $size: before.inventory.length } },
    ...before.inventory.map((item) => ({
      inventory: { $elemMatch: {
        itemId: item.itemId, stock: item.stock, maxStock: item.maxStock,
        restockPerInterval: item.restockPerInterval,
      } },
    })),
  ];
  const set = { lastRestockAt: after.lastRestockAt };
  const arrayFilters = [];
  for (let i = 0; i < before.inventory.length; i++) {
    const previous = before.inventory[i];
    const next = after.inventory[i];
    if (previous.itemId !== next.itemId || !Number.isFinite(next.stock) ||
        next.stock < 0 || next.stock > previous.maxStock) {
      throw new Error('Invalid market inventory change');
    }
    if (previous.stock !== next.stock) {
      const name = `item${i}`;
      set[`inventory.$[${name}].stock`] = next.stock;
      arrayFilters.push({ [`${name}.itemId`]: previous.itemId });
    }
  }
  const result = await Market.findOneAndUpdate(
    {
      marketId: before.marketId,
      solarSystemId: before.solarSystemId,
      lastRestockAt: before.lastRestockAt,
      restockIntervalMinutes: before.restockIntervalMinutes,
      $and: conditions,
    },
    { $set: set },
    { returnDocument: 'after', runValidators: true, ...(arrayFilters.length ? { arrayFilters } : {}) }
  );
  if (!result) throw new Error('Market inventory changed concurrently or no longer exists');
  return result.toObject();
}

async function appendMarketLedger(Market, marketId, solarSystemId, entry) {
  const result = await Market.findOneAndUpdate(
    { marketId, solarSystemId, 'ledger.transactionId': { $ne: entry.transactionId } },
    { $push: { ledger: entry } },
    { returnDocument: 'after', runValidators: true }
  );
  if (!result) throw new Error('Market ledger update conflicted or market no longer exists');
  return result.toObject();
}

module.exports = {
  upsertMarket,
  updateMarketInventory,
  appendMarketLedger,
  validateStationPlacementHosts,
};
