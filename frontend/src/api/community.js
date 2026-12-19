import { cached, post, remove } from "./client";

const POSTS_PER_PAGE = 30;

/** The newest `pages` pages of posts, without repeats if posts arrived since. */
export async function getCommunity(pages = 1) {
  const posts = new Map();
  let hasMore = false;
  for (let page = 0; page < pages; page += 1) {
    const data = await cached(
      `/community?limit=${POSTS_PER_PAGE}&skip=${page * POSTS_PER_PAGE}`,
      15000,
    );
    for (const item of data.posts) posts.set(item.id, item);
    hasMore = data.has_more;
    if (!hasMore) break;
  }
  return { posts: [...posts.values()], has_more: hasMore };
}
export const createPost = (body) => post("/community", body);
export const deletePost = (id) => remove(`/community/${id}`);
export const likePost = (id) => post(`/community/${id}/like`);
export const commentOnPost = (id, content) =>
  post(`/community/${id}/comments`, { content });

export const getClubs = (query = "", sport = "") =>
  cached(
    `/clubs?${new URLSearchParams({ q: query, ...(sport && { sport }) })}`,
    15000,
  );
export const getClub = (id) => cached(`/clubs/${id}`, 15000);
export const createClub = (club) => post("/clubs", club);
export const toggleClubMembership = (id) => post(`/clubs/${id}/membership`);
export const deleteClub = (id) => remove(`/clubs/${id}`);

export const getSessions = ({
  city = "",
  sport = "",
  joined = false,
  ...dates
} = {}) =>
  cached(
    `/sessions?${new URLSearchParams({ city, sport, joined, ...dates })}`,
    15000,
  );
export const createSession = (session) => post("/sessions", session);
export const toggleSessionRsvp = (id) => post(`/sessions/${id}/rsvp`);
export const cancelSession = (id) => remove(`/sessions/${id}`);
