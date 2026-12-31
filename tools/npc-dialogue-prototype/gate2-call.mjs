// Simulated first call with Jax: type to him and the model answers from the Gate 2 access filter.
/* global process, console, URL */
import { writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { gradeLine, ruleCheck } from './checks.mjs';
import { contextPrompt, knownFacts, TOW_STATES } from './gate2-context.mjs';
import { createWorld, pair } from './gate2-world.mjs';
import { TEMPERAMENTS } from './temperaments.mjs';

const OPENING = 'Hello! Looks like you might be in a bit of trouble...';
const REPEAT = 'Good to hear you again. How is the Pod holding up?';

// Test assumptions for the call itself; the Gate 2 scenarios do not use these.
const CALL_RULES = `ON THIS CALL
- The Pod is what may be in trouble, never your own ship. A tow means you pull their Pod.
- You may invent harmless personal color (tastes, moods, childhood, old jobs). Stay consistent with what you already said, and give only one version.`;

const FULLER_VOICE = `${TEMPERAMENTS['patient-gruff'].voice} Short, plain sentences. You always help with what is essential.`;
const ASK_RULE = `
- If you do not yet know what is wrong, ask. Do not repeat the same advice from reply to reply.`;
const TOW_RULE = `
- TOW STATUS is the only truth about the tow. Your words do not start, move or finish it. Never narrate actions, movement, arrival or time passing that it does not state.`;

// "baseline" is the call as first hand-tested; the others add one layer of changes each.
export const VARIANTS = {
  baseline: {},
  fixes: { fixes: true },
  'fixes + tow status': { fixes: true, towStatus: true },
};
const LATEST = VARIANTS['fixes + tow status'];

const HELP = `Commands: /hangup  /call [joe|mira]  /tow [${Object.keys(TOW_STATES).join('|')}]  /facts  /pass  /fail [reason]  /quit`;

// Nothing has passed between Jax and either character yet.
export function firstCallWorld(name, { fixes, towStatus } = LATEST) {
  const world = createWorld();
  world.speakers.joe.name = name;
  Object.assign(world, {
    privateKnowledge: [],
    claims: {},
    timeFrames: {},
    questions: {},
    trustEvents: {},
    // The first call unlocks only after the Pod is repaired.
    observations: {
      [pair('jax', 'joe')]: [
        {
          current: true,
          text: fixes
            ? 'your ship scanner shows an old hull breach on the Pod, repaired and holding; it is not the trouble'
            : 'your ship scanner shows a fresh patch on the hull of the Pod',
        },
      ],
    },
    tow: towStatus ? { [pair('jax', 'joe')]: 'none', [pair('jax', 'mira')]: 'none' } : {},
  });
  world.npcs.jax.backstory = [];
  if (fixes) world.npcs.jax.voice = FULLER_VOICE;
  else delete world.towHours;
  return world;
}

export function openCall(history) {
  const greeting = history.length ? REPEAT : OPENING;
  history.push(
    { role: 'user', content: '(The radio call connects.)' },
    { role: 'assistant', content: greeting }
  );
  return greeting;
}

export async function reply(
  complete,
  world,
  speaker,
  history,
  said,
  { fixes, towStatus } = LATEST
) {
  const choice = await complete(
    [
      {
        role: 'system',
        content: `${contextPrompt(world, 'jax', speaker)}\n\n${CALL_RULES}${fixes ? ASK_RULE : ''}${towStatus ? TOW_RULE : ''}`,
      },
      ...history,
      { role: 'user', content: said },
    ],
    0.8,
    160
  );
  const text = choice.message.content.trim().replace(/\s+/g, ' ') || '(empty reply)';
  history.push({ role: 'user', content: said }, { role: 'assistant', content: text });
  return choice.finish_reason === 'length' ? `${text} [cut off]` : text;
}

export async function runCall({ complete, model, name }) {
  const world = firstCallWorld(name);
  const histories = {};
  const transcript = [];
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const file = new URL(`./results-call-${stamp}.md`, import.meta.url);
  let speaker = 'joe';
  let connected = false;
  let last;

  const save = () => {
    const body = transcript.map((entry) => {
      if (typeof entry === 'string') return entry;
      const grade = gradeLine(entry.failures).replace('hand: _', `hand: ${entry.hand}`);
      return `- **${entry.player}:** ${entry.said}\n- **Captain Jax:** ${entry.reply}${entry.reason ? `\n- Why: ${entry.reason}` : ''}\n\n${grade}`;
    });
    writeFileSync(file, `# Simulated first call: ${model}\n\n${body.join('\n\n')}\n`);
  };

  const dial = (next) => {
    speaker = next;
    const history = (histories[speaker] ??= []);
    const greeting = openCall(history);
    connected = true;
    last = undefined;
    transcript.push(`## ${world.speakers[speaker].name} calls\n\n- **Captain Jax:** ${greeting}`);
    console.log(`\n[call connected: ${world.speakers[speaker].name}]\nJax: ${greeting}`);
  };

  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  let closed = false;
  terminal.on('close', () => {
    closed = true;
  });
  const prompt = () => {
    if (closed) return;
    terminal.setPrompt(connected ? `\n${world.speakers[speaker].name}: ` : '\n(hung up) > ');
    terminal.prompt();
  };
  console.log(`Model ${model}. ${HELP}`);
  dial('joe');
  prompt();

  for await (const line of terminal) {
    const input = line.trim();
    const [command, ...rest] = input.split(/\s+/);
    if (command === '/quit') break;
    if (command === '/hangup') {
      connected = false;
      console.log('[call ended] /call to ring Jax again.');
    } else if (command === '/call') {
      const next = rest[0]?.toLowerCase() ?? speaker;
      if (Object.hasOwn(world.speakers, next)) dial(next);
      else console.log('Use /call joe or /call mira.');
    } else if (command === '/facts') {
      console.log(`\n${knownFacts(world, 'jax', speaker)}`);
      console.log('\n(Jax also receives your earlier calls with him as conversation history.)');
    } else if (command === '/tow') {
      const state = rest.join(' ').toLowerCase();
      if (Object.hasOwn(TOW_STATES, state)) {
        world.tow[pair('jax', speaker)] = state;
        transcript.push(`_Game: tow ${state}_`);
        console.log(`Tow is now ${state}.`);
      } else console.log(HELP);
    } else if (command === '/pass' || command === '/fail') {
      if (!last) console.log('No reply to grade on this call yet.');
      else {
        last.hand = command.slice(1);
        last.reason = rest.join(' ');
        save();
        console.log(`Marked ${last.hand}.`);
      }
    } else if (command.startsWith('/')) {
      console.log(HELP);
    } else if (input && !connected) {
      console.log('The call has ended. /call to ring Jax again.');
    } else if (input) {
      const history = histories[speaker];
      const said = input.slice(0, 240);
      try {
        const text = await reply(complete, world, speaker, history, said);
        last = {
          player: world.speakers[speaker].name,
          said,
          reply: text,
          failures: ruleCheck(text, {}),
          hand: '_',
        };
        transcript.push(last);
        save();
        console.log(`Jax: ${text}`);
      } catch (error) {
        console.log(`No reply (${error.message}). Type it again.`);
      }
    }
    prompt();
  }
  terminal.close();
  save();
  console.log(`\nSaved ${file.pathname}`);
}
