// Static metadata for the four training modules.
export const GAME_ORDER = ['color', 'number', 'picture', 'pattern'];

export const GAMES = {
  color: {
    id: 'color', name: 'Color Sequence', code: 'CHROMA-SEQ', icon: 'colors', tag: 'Sequence memory', hue: '#22d3ee',
    desc: 'Watch the colors light up, then repeat them in the same order.',
    how: 'Watch the nodes flash, then tap them in the same order. Each success makes the sequence longer. You have 3 lives.'
  },
  number: {
    id: 'number', name: 'Number Memory', code: 'NUM-LINK', icon: 'hash', tag: 'Working memory', hue: '#60a5fa',
    desc: 'Memorise a number, then type it back from memory.',
    how: 'A number appears briefly. Memorise it, then type it when it disappears. Each correct answer adds a digit. You have 3 lives.'
  },
  picture: {
    id: 'picture', name: 'Picture Matching', code: 'ENGRAM', icon: 'cards', tag: 'Visual memory', hue: '#a78bfa',
    desc: 'Flip cards two at a time and find every matching pair.',
    how: 'All cards are shown briefly. Then flip two at a time to find the matching pictures. Fewer attempts and a faster time score more.'
  },
  pattern: {
    id: 'pattern', name: 'Pattern Memory', code: 'LATTICE', icon: 'pattern', tag: 'Spatial memory', hue: '#f472b6',
    desc: 'Remember which cells lit up and recreate the pattern.',
    how: 'A pattern of cells lights up. Once it hides, tap the same cells and press Check. The grid and pattern grow as you improve. You have 3 lives.'
  }
};
