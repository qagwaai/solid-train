'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { crc32 } = require('node:zlib');
const { openSeedArchive, openSeedArchiveBuffer } = require('../src/db/service/seed-archive');

async function archiveWith(t, files) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'solid-train-seed-archive-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const localRecords = [];
  const centralRecords = [];
  let offset = 0;
  for (const [filename, value] of files) {
    const name = Buffer.from(filename);
    const data = Buffer.from(value);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    localRecords.push(local, name, data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt32LE(crc32(data), 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centralRecords.push(central, name);
    offset += local.length + name.length + data.length;
  }
  const central = Buffer.concat(centralRecords);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  const archive = path.join(directory, 'input.zip');
  await fs.writeFile(archive, Buffer.concat([...localRecords, central, end]));
  return archive;
}

test('reads ZIP entries directly with explicit size limits', async (t) => {
  const archive = await openSeedArchive(await archiveWith(t, [['manifest.json', '{}']]));
  try {
    assert.equal((await archive.read('manifest.json', 2)).toString(), '{}');
    await assert.rejects(archive.read('manifest.json', 1), /exceeds size limit/);
    await assert.rejects(archive.read('missing.json', 10), /Missing seed archive entry/);
  } finally {
    archive.close();
  }
});

test('rejects case-colliding and unsafe ZIP entry names', async (t) => {
  const duplicate = await archiveWith(t, [
    ['data.json', '{}'],
    ['DATA.json', '{}'],
  ]);
  await assert.rejects(openSeedArchive(duplicate), /duplicate seed archive entry/);
  const unsafe = await archiveWith(t, [['../data.json', '{}']]);
  await assert.rejects(openSeedArchive(unsafe), /invalid relative path|Invalid.*entry/i);
});

test('reads nested archive bytes without extracting files', async (t) => {
  const file = await archiveWith(t, [['system.json', '{"id":"sol"}']]);
  const archive = await openSeedArchiveBuffer(await fs.readFile(file));
  try {
    assert.equal((await archive.read('system.json', 100)).toString(), '{"id":"sol"}');
  } finally {
    archive.close();
  }
});
