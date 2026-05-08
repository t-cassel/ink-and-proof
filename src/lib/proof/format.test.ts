import { describe, test, expect } from 'vitest';
import { formatDisclosure } from './format';

const empty = { research: null, factcheck: null, editing: null, drafting: null };

describe('formatDisclosure', () => {
  test('all null returns the no-AI sentence', () => {
    expect(formatDisclosure(empty)).toBe(
      'No AI was used in the creation of this work.'
    );
  });

  test('single category, no description', () => {
    expect(formatDisclosure({ ...empty, research: '' })).toBe(
      'The author used AI for research. The author did not use AI for fact-checking, copyediting, or drafting.'
    );
  });

  test('single category, short description in parens', () => {
    expect(formatDisclosure({ ...empty, research: 'to summarize FOMC transcripts' })).toBe(
      'The author used AI for research (to summarize FOMC transcripts). The author did not use AI for fact-checking, copyediting, or drafting.'
    );
  });

  test('description over 80 chars is omitted', () => {
    const long = 'a'.repeat(81);
    const out = formatDisclosure({ ...empty, research: long });
    expect(out).toBe(
      'The author used AI for research. The author did not use AI for fact-checking, copyediting, or drafting.'
    );
  });

  test('description exactly 80 chars is kept', () => {
    const exactly80 = 'a'.repeat(80);
    expect(formatDisclosure({ ...empty, research: exactly80 })).toContain(`(${exactly80})`);
  });

  test('whitespace-only description is treated as empty', () => {
    expect(formatDisclosure({ ...empty, research: '   ' })).toBe(
      'The author used AI for research. The author did not use AI for fact-checking, copyediting, or drafting.'
    );
  });

  test('two categories use "and" with no comma', () => {
    expect(formatDisclosure({ ...empty, research: '', editing: '' })).toBe(
      'The author used AI for research and copyediting. The author did not use AI for fact-checking or drafting.'
    );
  });

  test('three categories use Oxford comma "and" / single negation', () => {
    expect(formatDisclosure({ research: '', factcheck: '', editing: '', drafting: null })).toBe(
      'The author used AI for research, fact-checking, and copyediting. The author did not use AI for drafting.'
    );
  });

  test('all four set: only the affirmative sentence, no negation', () => {
    expect(formatDisclosure({ research: '', factcheck: '', editing: '', drafting: '' })).toBe(
      'The author used AI for research, fact-checking, copyediting, and drafting.'
    );
  });

  test('mixed: one with description, one without', () => {
    expect(formatDisclosure({ ...empty, research: 'gathered sources', editing: '' })).toBe(
      'The author used AI for research (gathered sources) and copyediting. The author did not use AI for fact-checking or drafting.'
    );
  });

  test('drafting only — the human-directed shape', () => {
    expect(formatDisclosure({ ...empty, drafting: 'drafted three sections' })).toBe(
      'The author used AI for drafting (drafted three sections). The author did not use AI for research, fact-checking, or copyediting.'
    );
  });

  test('category order in prose is research, fact-checking, copyediting, drafting (not key insertion order)', () => {
    // Object built in a different order — output should still follow workflow order
    const out = formatDisclosure({ drafting: '', editing: '', factcheck: '', research: '' });
    expect(out).toBe(
      'The author used AI for research, fact-checking, copyediting, and drafting.'
    );
  });

  test('null and undefined are equivalent', () => {
    // @ts-expect-error — testing runtime defensiveness
    expect(formatDisclosure({ research: undefined, factcheck: null, editing: null, drafting: null })).toBe(
      'No AI was used in the creation of this work.'
    );
  });
});