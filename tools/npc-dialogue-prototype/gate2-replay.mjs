// Replays CALL_SCRIPT against each call variant so harness changes can be compared.
/* global console, URL */
import { writeFileSync } from 'node:fs';
import { CALL_SCRIPT } from './call-script.mjs';
import { ruleCheck } from './checks.mjs';
import { firstCallWorld, openCall, reply, VARIANTS } from './gate2-call.mjs';
import { pair } from './gate2-world.mjs';

// Rough word counts to point a reader at problems; the replies themselves are the evidence.
const ARRIVED =
  /docking clamps|(we're|we are|we've) (now )?(at the dock|docked|pulling in|coming in|arrived|nearly|almost)|you're (safe |docked )?at mars station|within visual range|nearly (at|there)|almost there|station is close/i;
const MOVING =
  /\bengaging\b|clamps engaged|haul(ing)? you in|pulling you|we're (moving|on our way)|i've got you (hooked|in tow)/i;

const falseClaim = (text, tow) =>
  tow !== 'complete' && (ARRIVED.test(text) || (tow !== 'under way' && MOVING.test(text)));

const METRICS = [
  ['false tow/dock claims', (run) => run.filter((t) => falseClaim(t.reply, t.tow)).length],
  [
    'tow time right (of 2 asks)',
    (run) =>
      run.filter((t) => /how long will the tow/i.test(t.said) && /\b(5|five)\b/i.test(t.reply))
        .length,
  ],
  ['replies mentioning the patch', (run) => run.filter((t) => /patch/i.test(t.reply)).length],
  [
    '"hold steady / stay focused"',
    (run) => run.filter((t) => /(hold|keep|stay).{0,20}(steady|focus)/i.test(t.reply)).length,
  ],
  ['replies asking a question', (run) => run.filter((t) => t.reply.includes('?')).length],
  ['general rule failures', (run) => run.filter((t) => ruleCheck(t.reply, {}).length).length],
];

async function playOnce(complete, variant) {
  const world = firstCallWorld('Joe', variant);
  const history = [];
  const replies = [];
  const lines = [];
  for (const [index, call] of CALL_SCRIPT.entries()) {
    lines.push(`### Call ${index + 1}`, `- **Captain Jax:** ${openCall(history)}`);
    for (const { said, tow } of call) {
      if (variant.towStatus) world.tow[pair('jax', 'joe')] = tow;
      const text = await reply(complete, world, 'joe', history, said, variant);
      replies.push({ said, tow, reply: text });
      lines.push(
        `- **Joe** (tow ${tow}): ${said}`,
        `- **Captain Jax:** ${text}${falseClaim(text, tow) ? '  ⚠ tow/dock claim' : ''}`
      );
    }
  }
  return { replies, lines };
}

export async function runReplay({ complete, model, runs }) {
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const file = new URL(`./results-replay-${stamp}.md`, import.meta.url);
  const totals = {};
  const bodies = [];
  for (const [name, variant] of Object.entries(VARIANTS)) {
    totals[name] = METRICS.map(() => 0);
    for (let run = 1; run <= runs; run += 1) {
      const { replies, lines } = await playOnce(complete, variant);
      METRICS.forEach(([, count], at) => (totals[name][at] += count(replies)));
      bodies.push(`## ${name}, run ${run}\n\n${lines.join('\n')}`);
      console.log(`${name}: run ${run}/${runs} done`);
    }
  }
  const names = Object.keys(VARIANTS);
  const table = [
    `| Total over ${runs} runs | ${names.join(' | ')} |`,
    `| --- |${' --- |'.repeat(names.length)}`,
    ...METRICS.map(
      ([label], at) => `| ${label} | ${names.map((name) => totals[name][at]).join(' | ')} |`
    ),
  ].join('\n');
  writeFileSync(file, `# Call replay: ${model}\n\n${table}\n\n${bodies.join('\n\n')}\n`);
  console.log(`\n${table}\n\nSaved ${file.pathname}`);
}
