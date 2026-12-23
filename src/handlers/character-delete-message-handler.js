'use strict';

const { CHARACTER_DELETE_RESPONSE_EVENT, FirstCallRequiredError } = require('../model/character-delete');

class CharacterDeleteMessageHandler {
  /**
   * @param {Object} context
   */
  constructor(context) {
    this.context = context;
  }

  /**
   * Validate payload and produce base delete response.
   * @param {Object} payload
   * @returns {Object}
   */
  buildResponse(payload) {
    const playerName = this.context.toNonEmptyString(payload?.playerName);
    const characterId = this.context.toNonEmptyString(payload?.characterId);

    if (!playerName || !characterId) {
      return {
        success: false,
        message: 'playerName and characterId are required',
        playerName,
      };
    }

    const player = this.context.getPlayer(playerName);

    if (!player) {
      return {
        success: false,
        message: 'Player is not registered',
        playerName,
      };
    }

    const character = this.context.findCharacter(playerName, characterId);

    if (!character) {
      return {
        success: false,
        message: 'Character is not in player list',
        playerName: player.playerName,
        characterId,
      };
    }

    return {
      success: true,
      message: 'Character deleted successfully',
      playerName: player.playerName,
      characterId,
    };
  }

  /**
   * Delete character, detach from joined game state, and emit response.
   * @param {import('socket.io').Socket} socket
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async handle(socket, payload) {
    this.context.logHandlerMessage('character-delete-request', payload);

    this.context.refreshCharacterPresence(payload);

    const response = this.buildResponse(payload);

    if (response.success) {
      try {
        const player = await this.context.getPlayerAsync(response.playerName, { strict: true });
        if (player?.firstCall?.assigneeCharacterId === response.characterId && !player.firstCall.completed) {
          throw new FirstCallRequiredError();
        }
        await this.context.deleteCharacterAsync(payload?.playerName, payload?.characterId);
        // Keep game membership state in sync with persisted character deletion.
        this.context.detachCharacterFromGame(payload?.playerName, payload?.characterId);
      } catch (error) {
        this.context.log(`[character-delete-handler] Failed to delete character: ${error.message}`);
        response.success = false;
        if (error instanceof FirstCallRequiredError) {
          response.message = error.message;
          response.reason = 'first-call-required';
        } else {
          response.message = 'Failed to delete character: database error';
        }
      }
    }

    socket.emit(CHARACTER_DELETE_RESPONSE_EVENT, response);
    return response;
  }
}

module.exports = {
  CharacterDeleteMessageHandler,
};
