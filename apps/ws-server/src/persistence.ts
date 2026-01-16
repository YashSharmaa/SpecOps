import * as Y from 'yjs';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from './config';

// Initialize Supabase client
export const supabase: SupabaseClient = createClient(
  config.supabase.url,
  config.supabase.serviceKey
);

/**
 * Load Y.Doc from Supabase database
 */
export async function loadYDoc(documentId: string): Promise<Y.Doc> {
  const ydoc = new Y.Doc();

  try {
    const { data, error } = await supabase
      .from('document_ydoc_state')
      .select('ydoc_state')
      .eq('document_id', documentId)
      .single();

    if (error) {
      console.error(`Error loading Y.Doc for ${documentId}:`, error);
      // Return empty doc if not found (new document)
      return ydoc;
    }

    if (data?.ydoc_state) {
      // Apply the stored state to the document
      const state = Buffer.from(data.ydoc_state);

      // Only apply if buffer has content (skip empty buffers)
      if (state.length > 0) {
        try {
          Y.applyUpdate(ydoc, state);
          console.log(`Loaded Y.Doc for document ${documentId} (${state.length} bytes)`);
        } catch (applyError) {
          console.error(`Corrupted Y.Doc state for ${documentId}, resetting to empty:`, applyError instanceof Error ? applyError.message : 'Unknown error');
          // Clear corrupted state in database
          await supabase
            .from('document_ydoc_state')
            .update({ ydoc_state: Buffer.from([]) })
            .eq('document_id', documentId);
          console.log(`Reset corrupted state for document ${documentId}`);
        }
      } else {
        console.log(`Document ${documentId} has empty Y.Doc state (new document)`);
      }
    }
  } catch (error) {
    console.error(`Failed to load Y.Doc for ${documentId}:`, error);
  }

  return ydoc;
}

/**
 * Persist Y.Doc to Supabase database
 */
export async function persistYDoc(documentId: string, ydoc: Y.Doc): Promise<void> {
  try {
    const state = Y.encodeStateAsUpdate(ydoc);
    const stateBuffer = Buffer.from(state);

    const { error } = await supabase
      .from('document_ydoc_state')
      .upsert({
        document_id: documentId,
        ydoc_state: stateBuffer,
        clock: ydoc.store.clients.size,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      console.error(`Error persisting Y.Doc for ${documentId}:`, error);
      throw error;
    }

    console.log(`Persisted Y.Doc for document ${documentId} (${state.length} bytes)`);

    // Also update the document's last_edited_at timestamp
    await supabase
      .from('documents')
      .update({
        last_edited_at: new Date().toISOString(),
      })
      .eq('id', documentId);
  } catch (error) {
    console.error(`Failed to persist Y.Doc for ${documentId}:`, error);
    throw error;
  }
}

/**
 * Create a version snapshot
 */
export async function createVersionSnapshot(
  documentId: string,
  ydoc: Y.Doc,
  userId: string,
  changesSummary?: string
): Promise<void> {
  try {
    const state = Y.encodeStateAsUpdate(ydoc);
    const stateBuffer = Buffer.from(state);

    // Get current version number
    const { data: currentDoc } = await supabase
      .from('documents')
      .select('current_version')
      .eq('id', documentId)
      .single();

    const nextVersion = (currentDoc?.current_version || 0) + 1;

    // Create version snapshot
    const { error } = await supabase
      .from('document_versions')
      .insert({
        document_id: documentId,
        version_number: nextVersion,
        snapshot_ydoc: stateBuffer,
        created_by: userId,
        changes_summary: changesSummary || `Version ${nextVersion}`,
      });

    if (error) {
      console.error(`Error creating version snapshot for ${documentId}:`, error);
      throw error;
    }

    // Update document's current version
    await supabase
      .from('documents')
      .update({ current_version: nextVersion })
      .eq('id', documentId);

    console.log(`Created version ${nextVersion} for document ${documentId}`);
  } catch (error) {
    console.error(`Failed to create version snapshot for ${documentId}:`, error);
    throw error;
  }
}
