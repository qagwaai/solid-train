'use strict';

const dialogue = {
  en: {
    opening: 'Hello! Looks like you might be in a bit of trouble...',
    repeat: 'Good to hear you again. How is the Pod holding up?',
    repeatTow: 'Still weighing up that tow? Take your time.',
    repeatRepairs: 'Good to hear you again. Did you find a place for repairs?',
    choices: { repairs: 'Where can I get repairs?', tow: 'Can I trust you for a tow?', goodbye: 'Goodbye' },
    repairs: 'Check your range before you set out. If you can\'t make it, we can talk about a tow.',
    nearby: (name) => `The closest station on my chart is ${name}. `,
    unknown: 'I can\'t confirm a station close enough for repairs. ',
    tow: 'Check my transponder against the registry first. Only ask for a tow if you trust me. I won\'t hook up without your say-so.',
    careful: 'No rush. ',
    goodbye: 'Fly safe. Call me if you need me.',
  },
  it: {
    opening: 'Ciao! Sembra che tu sia un po\' nei guai...',
    repeat: 'Mi fa piacere risentirti. Come va con la capsula?',
    repeatTow: 'Stai ancora pensando al traino? Prenditi il tuo tempo.',
    repeatRepairs: 'Mi fa piacere risentirti. Hai trovato dove fare le riparazioni?',
    choices: { repairs: 'Dove posso fare le riparazioni?', tow: 'Posso fidarmi di te per un traino?', goodbye: 'Ciao' },
    repairs: 'Controlla l\'autonomia prima di partire. Se non basta, possiamo parlare di un traino.',
    nearby: (name) => `La stazione pi\u00f9 vicina sulla mia mappa \u00e8 ${name}. `,
    unknown: 'Non posso confermarti una stazione abbastanza vicina per le riparazioni. ',
    tow: 'Verifica prima il mio transponder nel registro. Chiedimi un traino solo se ti fidi. Non ti aggancio senza il tuo consenso.',
    careful: 'Non c\'\u00e8 fretta. ',
    goodbye: 'Vola con prudenza. Chiamami se hai bisogno.',
  },
};

function questionTopic(question) {
  if (/\b(tow(?:ing)?|trust|train[oa]|trainar\w*|fidar\w*|fido)\b/iu.test(question)) return 'tow';
  if (/\b(station[s]?|repair\w*|fix|stazion[ei]|ripar\w*)\b/iu.test(question)) return 'repairs';
  return null;
}

function choicesFor(locale) {
  return Object.entries(dialogue[locale].choices).map(([choiceId, text]) => ({ choiceId, text }));
}

function dialogueTurn(call, now, previous, station) {
  const words = dialogue[call.locale];
  const { topic = 'opening', question, variant } = call.pending || {};
  let captainText = words[topic];
  if (topic === 'opening' && previous) {
    captainText = previous.topic === 'tow' ? words.repeatTow
      : previous.topic === 'repairs' ? words.repeatRepairs : words.repeat;
  } else if (topic === 'repairs') {
    captainText = (station ? words.nearby(station) : words.unknown) + captainText;
  }
  if (variant === 'careful') captainText = words.careful + captainText;
  return {
    revision: call.revision + 1, at: new Date(now), topic,
    mode: question ? 'ai-assisted' : 'authored-only',
    speakerText: question || words.choices[topic] || null, captainText,
  };
}

async function selectVariant(modelId, topic, previousTopic) {
  if (!modelId) return null;
  // The model selects approved wording. Never transmit player text, identifiers or world data.
  const response = await fetch('http://127.0.0.1:1234/v1/chat/completions', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(3000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelId, max_tokens: 16, temperature: 0,
      // Reasoning models otherwise spend the token budget thinking and return no tone.
      reasoning_effort: 'none',
      messages: [
        { role: 'system', content: 'Jax is a friendly miner. Select a tone for station repairs or trust before towing. Answer only careful or direct.' },
        { role: 'user', content: `Previous topic: ${previousTopic}. Current topic: ${topic}.` },
      ],
    }),
  });
  if (!response.ok) {
    await response.body?.cancel();
    return null;
  }
  const variant = (await response.json())?.choices?.[0]?.message?.content;
  if (typeof variant !== 'string') return null;
  return ['careful', 'direct'].includes(variant.trim()) ? variant.trim() : null;
}

module.exports = { choicesFor, dialogueTurn, questionTopic, selectVariant };
