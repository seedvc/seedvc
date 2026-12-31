/** The picture some assistants show in the chat beside an answer (MCP Apps, 2026-01-26). One page draws all of them. */
export const VIEW = 'ui://seedvc/view';
export const VIEW_TYPE = 'text/html;profile=mcp-app';
export const EXTENSION = { 'io.modelcontextprotocol/ui': { mimeTypes: [VIEW_TYPE] } };

/** Tools worth a picture. The rest answer in words, so a conversation does not fill up with cards. */
const PICTURED = new Set(['seed_page', 'draft_update', 'seed_terms', 'seed_preview', 'seed_compare', 'venture_get', 'version_diff', 'facts_get', 'version_publish', 'link_create', 'member_invite', 'seed_loose_ends', 'ends_list', 'ends_ask', 'ends_show', 'confirmation_ask', 'questions_list', 'questions_answer', 'after_list', 'seed_where']);
export const pictured = (tool: string): { _meta?: { ui: { resourceUri: string } } } => (PICTURED.has(tool) ? { _meta: { ui: { resourceUri: VIEW } } } : {});

const about = { uri: VIEW, name: 'seed.vc', title: 'The page, ownership and approvals', description: 'Draws the answer: the page so far, who owns what, what is still open, or what is waiting for a person.', mimeType: VIEW_TYPE };
/** It asks for no network and no permissions, so it cannot send anything anywhere. */
const _meta = { ui: { csp: { connectDomains: [], resourceDomains: [] }, prefersBorder: true } };

/** Answers the three resource methods. Returns undefined for anything else, and null for an address we do not have. */
export function resources(method: string, params: Record<string, unknown>, page: () => string): Record<string, unknown> | null | undefined {
  if (method === 'resources/list') return { resources: [{ ...about, _meta }] };
  if (method === 'resources/templates/list') return { resourceTemplates: [] };
  if (method === 'resources/read') return params.uri === VIEW ? { contents: [{ uri: VIEW, mimeType: VIEW_TYPE, text: page(), _meta }] } : null;
  return undefined;
}
