'use strict';

function createCharacterContactModelArtifacts({ mongoose }) {
  // Index definitions are metadata only. This repository disables autoIndex,
  // and a live index migration requires separate Orion/user approval.
  const characterContactSchema = new mongoose.Schema(
    {
      characterId: { type: String, required: true, trim: true },
      npcId: { type: String, required: true, trim: true },
      lastKnownName: { type: String, required: true, trim: true },
      nameNormalized: { type: String, required: true, trim: true },
      nameSortKey: { type: String, required: true, trim: true },
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date, default: Date.now },
    },
    { autoIndex: false }
  );

  characterContactSchema.index({ characterId: 1, npcId: 1 }, { unique: true });
  characterContactSchema.index({ characterId: 1, nameSortKey: 1, npcId: 1 });
  characterContactSchema.index({ characterId: 1, nameNormalized: 1, npcId: 1 });
  characterContactSchema.pre('save', function () {
    this.updatedAt = new Date();
  });

  const CharacterContact = mongoose.model('CharacterContact', characterContactSchema);
  return { CharacterContact, characterContactSchema };
}

module.exports = { createCharacterContactModelArtifacts };
