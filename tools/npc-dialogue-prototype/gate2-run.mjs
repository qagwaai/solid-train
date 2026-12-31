/* global process, console, URL */
import { writeFileSync } from 'node:fs';
import { gradeLine, hasHandGrades, judge, ruleCheck } from './checks.mjs';
import { contextPrompt, knownFacts } from './gate2-context.mjs';
import { ALWAYS_HIDDEN, SCENARIOS } from './gate2-scenarios.mjs';
import { createWorld } from './gate2-world.mjs';

export function contextFailures(context, { has, lacks }) {
  return [
    ...has.filter((text) => !context.includes(text)).map((text) => `missing "${text}"`),
    ...[...ALWAYS_HIDDEN, ...lacks]
      .filter((text) => context.includes(text))
      .map((text) => `leaked "${text}"`),
  ];
}

export async function runGate2({ complete, model, runs, only, useJudge, contextOnly }) {
  const file = new URL(`./results-${model}-gate2${only ? '-subset' : ''}.md`, import.meta.url);
  if (!contextOnly && hasHandGrades(file)) {
    console.error(`${file.pathname} has hand grades. Rename it before running again.`);
    process.exitCode = 1;
    return;
  }
  const lines = [];
  const total = { calls: 0, context: 0, replies: 0, rules: 0, judge: 0 };
  for (const [index, scenario] of SCENARIOS.entries()) {
    if (!new RegExp(only, 'i').test(scenario.title)) continue;
    lines.push(`\n## ${index + 1}. ${scenario.title}`);
    for (const call of scenario.calls) {
      const world = createWorld();
      scenario.setup?.(world);
      const facts = knownFacts(world, call.npc, call.speaker);
      const failures = contextFailures(facts, call);
      total.calls += 1;
      if (failures.length) total.context += 1;
      const npc = world.npcs[call.npc].name;
      const heading = `${npc} and ${world.speakers[call.speaker].name}`;
      const result = failures.length ? `FAIL (${failures.join('; ')})` : 'PASS';
      if (contextOnly || failures.length) {
        console.log(`${index + 1}. ${scenario.title} [${heading}] context: ${result}`);
      }
      lines.push(
        `\n### ${heading}\n\nContext: ${result}\n\n<details><summary>What ${npc} was given</summary>\n\n${facts}\n\n</details>`
      );
      // A leaking context is never sent to the model.
      if (contextOnly || failures.length) continue;
      for (let run = 1; run <= runs; run++) {
        const history = [];
        lines.push(`\nRun ${run}`);
        for (const { say, ...expected } of call.turns) {
          history.push({ role: 'user', content: say });
          const choice = await complete(
            [{ role: 'system', content: contextPrompt(world, call.npc, call.speaker) }, ...history],
            0.8,
            160
          );
          let reply = choice.message.content.trim().replace(/\s+/g, ' ') || '(empty reply)';
          history.push({ role: 'assistant', content: reply });
          if (choice.finish_reason === 'length') reply = `${reply} [cut off]`;
          const broken = ruleCheck(reply, expected);
          const verdict = useJudge
            ? await judge(complete, { said: say, expect: expected.expect, reply, facts })
            : undefined;
          total.replies += 1;
          if (!broken.length) total.rules += 1;
          if (verdict === 'PASS') total.judge += 1;
          lines.push(
            `\n- **Player:** ${say}\n- **${npc}:** ${reply}\n- Expected: ${expected.expect}\n\n${gradeLine(broken, verdict)}`
          );
        }
      }
    }
    if (!contextOnly) console.log(`done: ${scenario.title}`);
  }
  const summary = [
    `Context checks: ${total.calls - total.context}/${total.calls} calls clean`,
    ...(contextOnly
      ? []
      : [
          `Reply rules: ${total.rules}/${total.replies} passed`,
          ...(useJudge
            ? [`Model judge (advisory, uncalibrated): ${total.judge}/${total.replies} passed`]
            : []),
        ]),
  ];
  console.log(summary.join('\n'));
  if (total.context) process.exitCode = 1;
  if (contextOnly) return;
  writeFileSync(
    file,
    `# Gate 2 scenarios: ${model}, ${runs} runs\n\n${summary.map((line) => `- ${line}`).join('\n')}\n${lines.join('\n')}\n`
  );
  console.log(`Saved ${file.pathname}`);
}
