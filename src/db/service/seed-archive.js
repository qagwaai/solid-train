'use strict';

const yauzl = require('yauzl');

function openZip(filePath) {
  return new Promise((resolve, reject) => {
    yauzl.open(filePath, { lazyEntries: true, autoClose: false }, (error, zip) => {
      if (error) reject(error);
      else resolve(zip);
    });
  });
}

function openZipBuffer(buffer) {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true, autoClose: false }, (error, zip) => {
      if (error) reject(error);
      else resolve(zip);
    });
  });
}

function safeEntryName(name) {
  return (
    typeof name === 'string' &&
    name.length > 0 &&
    !name.includes('\\') &&
    !name.includes(':') &&
    !name.startsWith('/') &&
    name.split('/').every((part) => part && part !== '.' && part !== '..')
  );
}

async function indexSeedArchive(zip) {
  const entries = new Map();
  const foldedNames = new Set();
  try {
    await new Promise((resolve, reject) => {
      zip.once('error', reject);
      zip.on('entry', (entry) => {
        const name = entry.fileName;
        const folded = name.toLowerCase();
        if (!safeEntryName(name) || foldedNames.has(folded)) {
          reject(new Error(`Invalid or duplicate seed archive entry: ${name}`));
          return;
        }
        entries.set(name, entry);
        foldedNames.add(folded);
        zip.readEntry();
      });
      zip.once('end', resolve);
      zip.readEntry();
    });
  } catch (error) {
    zip.close();
    throw error;
  }

  async function read(name, maxBytes) {
    const entry = entries.get(name);
    if (!entry) throw new Error(`Missing seed archive entry: ${name}`);
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 0 || entry.uncompressedSize > maxBytes) {
      throw new Error(`Seed archive entry exceeds size limit: ${name}`);
    }
    const stream = await new Promise((resolve, reject) => {
      zip.openReadStream(entry, (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    const parts = [];
    let length = 0;
    for await (const part of stream) {
      length += part.length;
      if (length > maxBytes) throw new Error(`Seed archive entry exceeds size limit: ${name}`);
      parts.push(part);
    }
    if (length !== entry.uncompressedSize) {
      throw new Error(`Seed archive entry has incorrect size: ${name}`);
    }
    return Buffer.concat(parts, length);
  }

  return { entries, read, close: () => zip.close() };
}

async function openSeedArchive(filePath) {
  return indexSeedArchive(await openZip(filePath));
}

async function openSeedArchiveBuffer(buffer) {
  return indexSeedArchive(await openZipBuffer(buffer));
}

module.exports = { openSeedArchive, openSeedArchiveBuffer };
