import { supabase } from './supabase';
import { Vocabulary, GrammarNote, TestResult } from '../types';

export const DbService = {
  // --- Vocabulary ---
  getVocab: async (): Promise<Vocabulary[]> => {
    const { data, error } = await supabase
      .from('vocabulary')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching vocab:', error);
      return [];
    }
    
    // Map DB types to App types if necessary (snake_case -> camelCase is handled if DB columns match or we map manually)
    // Added (data || []) safety check to prevent crash if data is null
    return (data || []).map((row: any) => ({
      id: row.id,
      word: row.word,
      meaning: row.meaning,
      example: row.example,
      learned: row.learned,
      createdAt: new Date(row.created_at).getTime()
    }));
  },

  addVocab: async (vocab: Vocabulary) => {
    const { error } = await supabase.from('vocabulary').insert({
      id: vocab.id,
      word: vocab.word,
      meaning: vocab.meaning,
      example: vocab.example,
      learned: vocab.learned,
      created_at: new Date(vocab.createdAt).toISOString(),
      user_id: (await supabase.auth.getUser()).data.user?.id
    });
    if (error) console.error('Error adding vocab:', error);
  },

  updateVocab: async (vocab: Vocabulary) => {
    const { error } = await supabase.from('vocabulary').update({
      word: vocab.word,
      meaning: vocab.meaning,
      example: vocab.example,
      learned: vocab.learned,
    }).eq('id', vocab.id);
    if (error) console.error('Error updating vocab:', error);
  },

  deleteVocab: async (id: string) => {
    const { error } = await supabase.from('vocabulary').delete().eq('id', id);
    if (error) console.error('Error deleting vocab:', error);
  },

  // --- Grammar ---
  getGrammar: async (): Promise<GrammarNote[]> => {
    const { data, error } = await supabase
      .from('grammar_notes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching grammar:', error);
      return [];
    }

    // Added (data || []) safety check
    return (data || []).map((row: any) => ({
      id: row.id,
      topic: row.topic,
      formula: row.formula,
      notes: row.notes,
      createdAt: new Date(row.created_at).getTime()
    }));
  },

  addGrammar: async (note: GrammarNote) => {
    const { error } = await supabase.from('grammar_notes').insert({
      id: note.id,
      topic: note.topic,
      formula: note.formula,
      notes: note.notes,
      created_at: new Date(note.createdAt).toISOString(),
      user_id: (await supabase.auth.getUser()).data.user?.id
    });
    if (error) console.error('Error adding grammar:', error);
  },

  updateGrammar: async (note: GrammarNote) => {
    const { error } = await supabase.from('grammar_notes').update({
      topic: note.topic,
      formula: note.formula,
      notes: note.notes,
    }).eq('id', note.id);
    if (error) console.error('Error updating grammar:', error);
  },

  deleteGrammar: async (id: string) => {
    const { error } = await supabase.from('grammar_notes').delete().eq('id', id);
    if (error) console.error('Error deleting grammar:', error);
  },

  // --- Tests ---
  getTests: async (): Promise<TestResult[]> => {
    const { data, error } = await supabase
      .from('test_results')
      .select('*')
      .order('date', { ascending: true });

    if (error) {
      console.error('Error fetching tests:', error);
      return [];
    }

    // Added (data || []) safety check
    return (data || []).map((row: any) => ({
      id: row.id,
      score: row.score,
      totalQuestions: row.total_questions,
      duration: row.duration,
      date: new Date(row.date).getTime()
    }));
  },

  addTest: async (result: TestResult) => {
    const { error } = await supabase.from('test_results').insert({
      id: result.id,
      score: result.score,
      total_questions: result.totalQuestions,
      duration: result.duration,
      date: new Date(result.date).toISOString(),
      user_id: (await supabase.auth.getUser()).data.user?.id
    });
    if (error) console.error('Error adding test:', error);
  },

  // --- Sync Local Data Migration ---
  syncLocalData: async (vocab: Vocabulary[], grammar: GrammarNote[], tests: TestResult[]) => {
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) return;

    if (vocab.length > 0) {
        // Use upsert to avoid duplicate key errors if run multiple times
        const { error } = await supabase.from('vocabulary').upsert(
            vocab.map(v => ({
                id: v.id,
                word: v.word,
                meaning: v.meaning,
                example: v.example,
                learned: v.learned,
                created_at: new Date(v.createdAt).toISOString(),
                user_id: user.id
            }))
        );
        if (error) console.error('Vocab sync error', error);
    }

    if (grammar.length > 0) {
        const { error } = await supabase.from('grammar_notes').upsert(
            grammar.map(n => ({
                id: n.id,
                topic: n.topic,
                formula: n.formula,
                notes: n.notes,
                created_at: new Date(n.createdAt).toISOString(),
                user_id: user.id
            }))
        );
        if (error) console.error('Grammar sync error', error);
    }

    if (tests.length > 0) {
        const { error } = await supabase.from('test_results').upsert(
            tests.map(t => ({
                id: t.id,
                score: t.score,
                total_questions: t.totalQuestions,
                duration: t.duration,
                date: new Date(t.date).toISOString(),
                user_id: user.id
            }))
        );
        if (error) console.error('Tests sync error', error);
    }
  }
};