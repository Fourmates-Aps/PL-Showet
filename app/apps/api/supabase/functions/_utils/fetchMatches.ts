import { handleError } from "./handleError.ts";

const SPORTMONKS_BASE_URL = Deno.env.get('SPORTMONKS_BASE_URL');
const SPORTMONKS_API_KEY = Deno.env.get('SPORTMONKS_API_KEY');

export const fetchMatches = async (endpoint: string, params = "") => {
  const apiUrl = `${SPORTMONKS_BASE_URL}/fixtures/${endpoint}?api_token=${SPORTMONKS_API_KEY}&include=participants;scores${params}`;

  const response = await fetch(apiUrl);

  if (!response.ok) {
    handleError("Fetching matches", response.statusText);
  }

  return await response.json();
};
