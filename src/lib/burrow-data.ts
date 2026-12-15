import type { SupabaseClient, User } from "@supabase/supabase-js";
import { isAdminEmail } from "./admin";
import { deriveFallbackUsername } from "./username";
import type {
  AcceptedFriend,
  BurrowData,
  CapybaraState,
  Profile,
  UserProgression,
} from "./types";

const PROFILE_COLUMNS =
  "id, display_name, preferred_study_name, target_exam, target_date, daily_study_target_mins, preferred_subjects, onboarding_completed, created_at, updated_at";

const PROGRESSION_COLUMNS =
  "user_id, level, xp, coins, streak, last_study_date, updated_at";

const CAPYBARA_COLUMNS =
  "user_id, capybara_name, mood, energy, equipped_accessory, room_theme, updated_at";

export class BurrowDatabaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BurrowDatabaseError";
  }
}

export const SUPABASE_GRANT_FIX_SQL = `-- Run this in Supabase Dashboard -> SQL Editor -> New Query
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.user_progression to authenticated;
grant select, insert, update, delete on table public.capybara_state to authenticated;
grant execute on function public.set_updated_at() to authenticated;`;

export function deriveInitialDisplayName(user: User): string {
  const metaUsername =
    typeof user.user_metadata?.username === "string"
      ? user.user_metadata.username.trim()
      : "";
  if (metaUsername) return deriveFallbackUsername(metaUsername, user.id);
  const metaName =
    typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name.trim()
      : "";
  if (metaName) return deriveFallbackUsername(metaName, user.id);
  const emailPrefix = user.email?.split("@")[0]?.trim();
  return deriveFallbackUsername(emailPrefix || "capy", user.id);
}

type BaseProfile = Omit<Profile, "friend_code" | "is_invisible" | "username" | "username_updated_at">;

/**
 * Ensures clean personal state rows exist for the authenticated user
 * (Level 1, 0 XP, 0 Coins, 0 Streak — zero fabricated history) and returns them.
 * All queries strictly run as the authenticated user under Supabase RLS.
 */
export async function ensureAndLoadBurrowData(
  supabase: SupabaseClient,
  user: User
): Promise<BurrowData> {
  const initialName = deriveInitialDisplayName(user);

  const [
    profileRes,
    progressionRes,
    capybaraRes,
    friendCodeRes,
    usernameRes,
    friendsRes,
    unreadSharedRes,
    adminRpcRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", user.id)
      .maybeSingle<BaseProfile>(),
    supabase
      .from("user_progression")
      .select(PROGRESSION_COLUMNS)
      .eq("user_id", user.id)
      .maybeSingle<UserProgression>(),
    supabase
      .from("capybara_state")
      .select(CAPYBARA_COLUMNS)
      .eq("user_id", user.id)
      .maybeSingle<CapybaraState>(),
    supabase
      .from("profiles")
      .select("friend_code, is_invisible")
      .eq("id", user.id)
      .maybeSingle<{ friend_code: string | null; is_invisible: boolean | null }>(),
    supabase
      .from("profiles")
      .select("username, username_updated_at")
      .eq("id", user.id)
      .maybeSingle<{ username: string | null; username_updated_at: string | null }>(),
    supabase.rpc("get_accepted_friends"),
    supabase
      .from("shared_materials")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", user.id)
      .eq("is_read", false),
    supabase.rpc("is_capy_admin"),
  ]);

  if (profileRes.error) {
    throw new BurrowDatabaseError(
      `Failed to load profile: ${profileRes.error.message}`
    );
  }
  if (progressionRes.error) {
    throw new BurrowDatabaseError(
      `Failed to load progression: ${progressionRes.error.message}`
    );
  }
  if (capybaraRes.error) {
    throw new BurrowDatabaseError(
      `Failed to load capybara state: ${capybaraRes.error.message}`
    );
  }

  let baseProfile = profileRes.data;
  if (!baseProfile) {
    const { data, error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          display_name: initialName,
          target_exam: "UTBK/SNBT",
          daily_study_target_mins: 60,
          preferred_subjects: [],
          onboarding_completed: false,
        },
        { onConflict: "id" }
      )
      .select(PROFILE_COLUMNS)
      .single<BaseProfile>();
    if (error || !data) {
      throw new BurrowDatabaseError(
        `Failed to initialize profile: ${error?.message ?? "Unknown error"}`
      );
    }
    baseProfile = data;
  }

  let progression = progressionRes.data;
  if (!progression) {
    const { data, error } = await supabase
      .from("user_progression")
      .upsert(
        {
          user_id: user.id,
          level: 1,
          xp: 0,
          coins: 0,
          streak: 0,
        },
        { onConflict: "user_id" }
      )
      .select(PROGRESSION_COLUMNS)
      .single<UserProgression>();
    if (error || !data) {
      throw new BurrowDatabaseError(
        `Failed to initialize progression: ${error?.message ?? "Unknown error"}`
      );
    }
    progression = data;
  }

  let capybara = capybaraRes.data;
  if (!capybara) {
    const { data, error } = await supabase
      .from("capybara_state")
      .upsert(
        {
          user_id: user.id,
          capybara_name: "Mochi",
          mood: "cozy",
          energy: 100,
          room_theme: "warm_burrow",
        },
        { onConflict: "user_id" }
      )
      .select(CAPYBARA_COLUMNS)
      .single<CapybaraState>();
    if (error || !data) {
      throw new BurrowDatabaseError(
        `Failed to initialize capybara state: ${error?.message ?? "Unknown error"}`
      );
    }
    capybara = data;
  }

  // Optional Friends & Friend Code layer: degrades cleanly before friends_migration.sql is applied
  let friendCode = !friendCodeRes.error
    ? (friendCodeRes.data?.friend_code ?? null)
    : null;

  // Only re-read friend_code right after first-time profile initialization
  if (!profileRes.data && !friendCodeRes.error && !friendCode) {
    const retryCode = await supabase
      .from("profiles")
      .select("friend_code")
      .eq("id", user.id)
      .maybeSingle<{ friend_code: string | null }>();
    if (!retryCode.error) {
      friendCode = retryCode.data?.friend_code ?? null;
    }
  }

  const isInvisible = !friendCodeRes.error
    ? Boolean(friendCodeRes.data?.is_invisible)
    : false;

  const friendsSchemaReady = !friendCodeRes.error && !friendsRes.error;
  const friends: AcceptedFriend[] =
    !friendsRes.error && Array.isArray(friendsRes.data)
      ? (friendsRes.data as AcceptedFriend[])
      : [];

  const unreadSharedCount =
    !unreadSharedRes.error && typeof unreadSharedRes.count === "number"
      ? unreadSharedRes.count
      : 0;

  const username = !usernameRes.error ? (usernameRes.data?.username ?? null) : null;
  const usernameUpdatedAt = !usernameRes.error
    ? (usernameRes.data?.username_updated_at ?? null)
    : null;

  const isDbAdmin = !adminRpcRes.error && adminRpcRes.data === true;

  return {
    email: user.email ?? "",
    isAdmin: isAdminEmail(user.email) || isDbAdmin,
    profile: {
      ...baseProfile,
      username,
      username_updated_at: usernameUpdatedAt,
      friend_code: friendCode,
      is_invisible: isInvisible,
    },
    progression,
    capybara,
    friends,
    friendsSchemaReady,
    unreadSharedCount,
  };
}
