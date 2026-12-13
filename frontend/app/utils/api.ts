// Shapes returned by the FastAPI backend (backend/app/content.py).

export interface ConceptCard {
  slug: string
  title: string
  summary: string
  tags: string[]
  figure_url: string | null
}

export interface Concept extends ConceptCard {
  body: string
  tweet: string | null
}

export interface PostResult {
  sent: boolean
  text: string
  chars: number
  media: string | null
  tweet_id: string | null
  url: string | null
  reason: string | null
}

export const OWNER_TOKEN_KEY = 'fpg-owner-token'

export function readOwnerToken(): string {
  try {
    return localStorage.getItem(OWNER_TOKEN_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveOwnerToken(token: string): void {
  try {
    if (token) localStorage.setItem(OWNER_TOKEN_KEY, token)
    else localStorage.removeItem(OWNER_TOKEN_KEY)
  } catch {
    /* private window etc. */
  }
}
