// Mission content and progression stay independent from Three.js presentation.
export const MISSION01 = Object.freeze({
  id: 'mission-01',
  title: 'The Queen Wants Tea',
  targets: Object.freeze({
    guard: Object.freeze({ name: 'Card Guard', x: 29, z: 27, actor: 'guard' }),
    queen: Object.freeze({ name: "Queen's Card Tower", x: 0, z: -38, actor: 'queen' }),
    tea: Object.freeze({ name: 'Whimsical Tea Cart', x: -35, z: -23, actor: 'tea_vendor' }),
    rabbit: Object.freeze({ name: 'White Rabbit', x: 0, z: 8, actor: 'rabbit' }),
    olderAlice: Object.freeze({ name: 'Looking Glass Garden', x: 35, z: -35, actor: 'older_alice' })
  }),
  beats: Object.freeze({
    guard: Object.freeze({ objective: 'Speak to the Card Guard', target: 'guard' }),
    queen: Object.freeze({ objective: 'Drive into town and meet the Queen', target: 'queen' }),
    tea: Object.freeze({ objective: 'Fetch the Queen a cup of tea', target: 'tea' }),
    returnTea: Object.freeze({ objective: 'Bring the tea back to the Queen', target: 'queen' }),
    rabbit: Object.freeze({ objective: 'Find the White Rabbit', target: 'rabbit' }),
    olderAlice: Object.freeze({ objective: 'Find your older self', target: 'olderAlice' }),
    complete: Object.freeze({ objective: 'You found the other Alice', target: null })
  })
});

const EXPECTED_ACTOR = Object.freeze({
  guard: 'guard',
  queen: 'queen',
  tea: 'tea_vendor',
  returnTea: 'queen',
  rabbit: 'rabbit',
  olderAlice: 'older_alice'
});

const NEXT_BEAT = Object.freeze({
  guard: 'queen',
  queen: 'tea',
  tea: 'returnTea',
  returnTea: 'rabbit',
  rabbit: 'olderAlice',
  olderAlice: 'complete'
});

export function createMission01() {
  return { id: MISSION01.id, beat: 'guard', teaCollected: false, worldChanged: false, elapsed: 0 };
}

export function currentObjective(state) {
  return MISSION01.beats[state.beat] || MISSION01.beats.complete;
}

export function currentTarget(state) {
  const key = currentObjective(state).target;
  return key ? MISSION01.targets[key] : null;
}

export function interactMission(state, actor) {
  if (state.beat === 'complete' || EXPECTED_ACTOR[state.beat] !== actor) {
    return { accepted: false, state, line: '' };
  }

  const beat = NEXT_BEAT[state.beat];
  const next = { ...state, beat };
  if (actor === 'tea_vendor') next.teaCollected = true;
  if (state.beat === 'returnTea') next.worldChanged = true;

  const lines = {
    guard: 'The Queen is waiting at the tall card tower. Take my roadster and follow the gold marker.',
    queen: 'I have three errands for you. First, bring tea from the crooked market; then find the White Rabbit and the Alice he keeps talking about.',
    tea_vendor: 'Jasmine tea, sealed for the Queen. Take my teapot tea-bike and ride it back safely.',
    returnTea: 'Splendid! Let Wonderland bloom again. The White Rabbit knows where your story goes next.',
    rabbit: 'Your older self is at the Looking Glass Garden. Follow the new gold trail.',
    olderAlice: 'You found me. Together, we can leave Wonderland.'
  };
  return { accepted: true, state: next, line: lines[state.beat] };
}
