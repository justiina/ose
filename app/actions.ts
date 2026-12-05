"use server";

import { createClient } from "@/utils/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import {
  LoginResultType,
  UserType,
  EventsByDateType,
  AddEventType,
  EditEventType,
  GetUserType,
  EventType,
  InvitedUserType,
  GetInvitedUserType,
  CalloutTrainingType,
  AddToInvitedUsersType,
  ResetPasswordType,
  GetResetPasswordType,
  CreateGroupType,
  GroupType,
  VirtaPlanningType
} from "./components/Types";

// USER FUNCTIONS
export const login = async (
  email: string,
  password: string,
): Promise<LoginResultType> => {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status === 400) {
      return { success: false, reason: "INVALID_CREDENTIALS" };
    }
    return { success: false, reason: "UNKNOWN" };
  }
  return { success: true };
};

export const signup = async (
  email: string,
  password: string,
  firstName: string,
  lastName: string,
  isAdmin?: boolean,
): Promise<{ error?: string }> => {
  const supabase = await createClient();
  const data = {
    email,
    password,
  };
  const { error } = await supabase.auth.signUp(data);
  if (error) {
    if (error.message === "User already registered") {
      return {
        error:
          "Annettu sähköposti on jo rekisteröity\nPaina Unohtuiko salasana? -linkkiä nollataksesi salasanan.",
      };
    }
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  } else {
    // Remove invitation from invitedUsers table
    const { error } = await supabase
      .from("invitedUsers")
      .delete()
      .eq("email", email);
    if (error) {
      return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
    }
    // update users and adminUsers tables
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user !== undefined) {
      const uid = user?.id;
      const { error } = await supabase
        .from("users")
        .insert([{ id: uid, email, firstName, lastName }]);
      if (error) {
        return {
          error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
        };
      }
      if (isAdmin) {
        const { error } = await supabase
          .from("adminUsers")
          .insert([{ user_id: uid, email }]);
        if (error) {
          return {
            error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
          };
        }
      }
    }
    return {};
  }
};

export const logout = async () => {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
};

export const deleteUser = async (
  uid: string,
): Promise<{ success: boolean; error?: string }> => {
  try {
    const supabase = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SERVICE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );

    // Delete user from authentication
    const { data, error: authError } =
      await supabase.auth.admin.deleteUser(uid);

    if (authError) {
      console.error(
        "Delete user error:",
        authError.message,
        "Code:",
        authError.code,
      );

      return { success: false, error: "Jotain meni vikaan!\nYritä uudestaan." };
    }

    // Delete user info from the users table
    const { error: tableError } = await supabase
      .from("users")
      .delete()
      .eq("id", uid);
    if (tableError) {
      return {
        success: false,
        error: "Jotain meni vikaan (users table)!\nYritä uudestaan.",
      };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: "Unexpected error occurred. Please try again.",
    };
  }
};

export const getUserByEmail = async (email: string): Promise<boolean | any> => {
  const supabase = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SERVICE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
  try {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email);
    if (error) {
      return {
        error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
      };
    }
    if (data && data.length > 0) {
      return true;
    } else return false;
  } catch (error) {
    return {
      error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
    };
  }
};

export const resetPassword = async (
  id: string,
  password: string,
): Promise<boolean | any> => {
  const supabase = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SERVICE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
  try {
    const { error } = await supabase.auth.admin.updateUserById(id, {
      password,
    });
    if (error) {
      console.log(error.message);
      throw new Error(error.message);
    } else {
      return true;
    }
  } catch (error) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const addToPasswordResets = async (
  token: string,
  email: string,
): Promise<boolean | any> => {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("passwordResets")
      .insert([{ token, email }]);
    if (error) {
      console.log(error.message);
      throw new Error(error.message);
    } else {
      return true;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const deleteFromPasswordResets = async (
  token: string,
): Promise<boolean | any> => {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("passwordResets")
      .delete()
      .eq("token", token);
    if (error) {
      console.log(error.message);
      throw new Error(error.message);
    } else {
      return true;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const getResetPasswordInfo = async (
  token: string,
): Promise<GetResetPasswordType> => {
  const supabase = await createClient();
  try {
    const { data: userData, error } = await supabase
      .from("passwordResets")
      .select()
      .eq("token", token);
    if (error) {
      console.log(error);
      return {
        userData: null,
        error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
      };
    }
    if (userData && userData.length > 0) {
      const userObject = userData[0];
      const mappedUserData: ResetPasswordType = {
        created_at: userObject.created_at,
        token: userObject.token,
        email: userObject.email,
      };
      return { userData: mappedUserData, error: null };
    } else {
      return {
        userData: null,
        error: "Käyttäjätietoja ei löytynyt.\nOle yhteydessä sihteeriin.",
      };
    }
  } catch (error: any) {
    return {
      userData: null,
      error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
    };
  }
};

export const getUidByEmail = async (email: string): Promise<string | any> => {
  const supabase = await createClient();
  try {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email);
    if (error) {
      return {
        error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
      };
    }
    if (data && data.length > 0) {
      const uid = data[0].id;
      return { uid };
    }
  } catch (error) {
    return {
      error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
    };
  }
};

// USER ADMIN
export const addToInvitedUsers = async (
  data: AddToInvitedUsersType,
): Promise<boolean | any> => {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("invitedUsers").insert(data);
    if (error) {
      console.log(error.message);
      throw new Error(error.message);
    } else {
      return true;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const getInvitedUsers = async () => {
  const supabase = await createClient();
  try {
    const { data: userData } = await supabase.from("invitedUsers").select("*");
    if (userData) {
      return userData;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const getInvitedUserByToken = async (
  token: string,
): Promise<GetInvitedUserType> => {
  const supabase = await createClient();
  try {
    const { data: userData, error } = await supabase
      .from("invitedUsers")
      .select()
      .eq("token", token);
    if (error) {
      console.log(error);
      return {
        userData: null,
        error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
      };
    }
    if (userData && userData.length > 0) {
      const userObject = userData[0];
      const mappedUserData: InvitedUserType = {
        created_at: userObject.created_at,
        token: userObject.token,
        email: userObject.email,
        firstName: userObject.firstName,
        lastName: userObject.lastName,
        isAdmin: userObject.isAdmin,
      };
      return { userData: mappedUserData, error: null };
    } else {
      return {
        userData: null,
        error: "Käyttäjätietoja ei löytynyt.\nOle yhteydessä sihteeriin.",
      };
    }
  } catch (error: any) {
    return {
      userData: null,
      error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
    };
  }
};

export const isAdmin = async (): Promise<boolean> => {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      return false;
    }
    const { data, error } = await supabase
      .from("adminUsers")
      .select("user_id")
      .eq("user_id", user.id)
      .limit(1);
    if (error) {
      return false;
    }
    return !!data && data.length > 0;
  } catch {
    return false;
  }
};

export const getAdminUsers = async () => {
  const supabase = await createClient();
  try {
    const { data: userData } = await supabase.from("adminUsers").select("*");
    if (userData) {
      return userData;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

// USER INFO FROM SUPABASE DATABASE
export const getUserInfo = async (): Promise<GetUserType> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user !== undefined && user !== null) {
    const uid = user.id;
    try {
      const { data: userData, error } = await supabase
        .from("users")
        .select()
        .eq("id", uid);
      if (error) {
        throw new Error(error.message);
      }

      if (userData && userData.length > 0) {
        const userObject = userData[0];
        const mappedUserData: UserType = {
          id: userObject.id,
          created: userObject.created,
          firstName: userObject.firstName,
          lastName: userObject.lastName,
          email: userObject.email,
          phoneNumber: userObject.phoneNumber,
          group: userObject.group,
          role: userObject.role,
          showName: userObject.showName || false, // default to false if not provided
          showEmail: userObject.showEmail || false, // default to false if not provided
          showPhoneNumber: userObject.showPhoneNumber || false, // default to false if not provided
          isCalloutMember: userObject.isCalloutMember || false,
        };

        return { userData: mappedUserData, error: null };
      } else {
        return { userData: null, error: "Jotain meni vikaan" };
      }
    } catch (error: any) {
      return {
        userData: null,
        error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
      };
    }
  } else {
    return { userData: null, error: "User not found" };
  }
};

export const getUserById = async (uid: string): Promise<GetUserType> => {
  const supabase = await createClient();
  try {
    const { data: userData, error } = await supabase
      .from("users")
      .select()
      .eq("id", uid);
    if (error) {
      throw new Error(error.message);
    }
    if (userData && userData.length > 0) {
      const userObject = userData[0];
      const mappedUserData: UserType = {
        id: userObject.id,
        created: userObject.created,
        firstName: userObject.firstName,
        lastName: userObject.lastName,
        email: userObject.email,
        phoneNumber: userObject.phoneNumber,
        group: userObject.group,
        role: userObject.role,
        showName: userObject.showName || false, // default to false if not provided
        showEmail: userObject.showEmail || false, // default to false if not provided
        showPhoneNumber: userObject.showPhoneNumber || false, // default to false if not provided
        isCalloutMember: userObject.isCalloutMember || false,
      };
      return { userData: mappedUserData, error: null };
    } else {
      return { userData: null, error: null };
    }
  } catch (error: any) {
    return {
      userData: null,
      error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
    };
  }
};

export const getAdminById = async (uid: string): Promise<boolean> => {
  const supabase = await createClient();
  try {
    const { data, error } = await supabase
      .from("adminUsers")
      .select("user_id")
      .eq("user_id", uid)
      .single();
    return !!data && !error;
  } catch (error) {
    return false;
  }
};

export const addToAdmins = async (
  uid: string,
  email: string | null,
): Promise<boolean> => {
  const supabase = await createClient();
  try {
    const { data, error } = await supabase
      .from("adminUsers")
      .upsert([{ user_id: uid, email: email }], { onConflict: "user_id" })
      .select();
    return !!data && !error;
  } catch (error) {
    return false;
  }
};

export const removeFromAdmins = async (uid: string): Promise<boolean> => {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("adminUsers")
      .delete()
      .eq("user_id", uid);
    console.log("uid:", uid);
    return !error;
  } catch (error) {
    return false;
  }
};

export const updateUserInfo = async (
  data: Partial<UserType>,
): Promise<boolean | string> => {
  const supabase = await createClient();

  try {
    // Fetch the current user
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData?.user) {
      console.error("Error fetching user:", authError);
      return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
    }

    const uid = authData.user.id;
    console.log(uid);

    // Update the user data
    const { data: updatedData, error: updateError } = await supabase
      .from("users")
      .update(data)
      .eq("id", uid);

    if (updateError) {
      return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
    }

    return true;
  } catch (error) {
    console.error("Unexpected error:", error);
    return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
  }
};

export const updateUserById = async (
  data: Partial<UserType>,
): Promise<boolean | string> => {
  const supabase = await createClient();

  try {
    const uid = data.id;

    // Update the user data
    const { data: updatedData, error: updateError } = await supabase
      .from("users")
      .update(data)
      .eq("id", uid);

    if (updateError) {
      console.error("Error updating user info:", updateError);
      return "Muokkaus epäonnistui!\nYritä myöhemmin uudestaan.";
    }
    return true;
  } catch (error) {
    console.error("Unexpected error:", error);
    return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
  }
};

export const getFirstName = async (uid: string | null): Promise<string> => {
  const supabase = await createClient();
  try {
    if (uid === null || uid === undefined) {
      return "";
    } else {
      const { data: userData } = await supabase
        .from("users")
        .select("firstName")
        .eq("id", uid)
        .single();
      const firstName = userData?.firstName;
      if (firstName) {
        return firstName;
      } else {
        return "";
      }
    }
  } catch (error) {
    console.error("Error updating user info:", error);
    return "";
  }
};

export const getAllUsers = async () => {
  const supabase = await createClient();
  try {
    const { data: userData } = await supabase
      .from("users")
      .select("*")
      .order("lastName", { ascending: true });
    if (userData) {
      return userData;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const getAllUsersWithConsent = async () => {
  const supabase = await createClient();
  try {
    const { data: userData } = await supabase
      .from("users")
      .select("*")
      .eq("showName", true)
      .order("lastName", { ascending: true });
    if (userData) {
      return userData;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

// EVENT FUNCTIONS

export const getEvents = async () => {
  const supabase = await createClient();
  try {
    const { data: eventData } = await supabase.from("events").select("*");
    if (eventData) {
      return eventData;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const getEventsByDate = async (
  date: string,
): Promise<EventsByDateType> => {
  const supabase = await createClient();
  try {
    const { data: eventData, error } = await supabase
      .from("events")
      .select("*")
      .eq("date", date)
      .order("time", { ascending: true })
      .order("type", { ascending: true });
    if (error) {
      throw new Error(error.message);
    }
    if (eventData) {
      return { eventData, error: null };
    }
    return { eventData: null, error: null };
  } catch (error: any) {
    return {
      eventData: null,
      error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
    };
  }
};

export const getEventById = async (id: string): Promise<EditEventType> => {
  const supabase = await createClient();
  try {
    const { data: eventData, error } = await supabase
      .from("events")
      .select()
      .eq("id", id)
      .single();
    if (error) {
      console.log(error);
      return {
        eventData: null,
        error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
      };
    }
    if (eventData) {
      return { eventData, error: null };
    }
    return { eventData: null, error: null };
  } catch (error: any) {
    return {
      eventData: null,
      error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan.",
    };
  }
};

export const getGroupEvents = async () => {
  const supabase = await createClient();
  try {
    const { data: eventData } = await supabase
      .from("events")
      .select("*")
      .order("date", { ascending: false });
    if (eventData) {
      return eventData;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const saveEvent = async (data: AddEventType): Promise<boolean | any> => {
  // Remove properties with empty strings or zero values
  const cleanData = Object.fromEntries(
    Object.entries(data).filter(([_, value]) => value !== "" && value !== 0),
  );

  const supabase = await createClient();
  try {
    const { error } = await supabase.from("events").insert(cleanData);
    if (error) {
      throw new Error(error.message);
    } else {
      return true;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const deleteEvent = async (eventId: string): Promise<boolean | any> => {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("events").delete().eq("id", eventId);
    if (error) {
      console.log(error.message);
      throw new Error(error.message);
    } else {
      return true;
    }
  } catch (error) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const updateEvent = async (
  updatedData: Partial<EventType>,
): Promise<boolean | string> => {
  const supabase = await createClient();
  try {
    const id = updatedData.id;
    if (id) {
      const { data, error } = await supabase
        .from("events")
        .update(updatedData)
        .eq("id", id);
      if (error) {
        console.log(error);
        return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
      }
      if (data) {
        return true;
      }
    }
  } catch (error) {
    console.error("Error updating user info:", error);
    return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
  }
  // Return notification if none of the conditions are met
  return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
};

// GROUP FUNCTIONS

export const createGroup = async (
  data: CreateGroupType,
): Promise<boolean | { error: string }> => {
  const supabase = await createClient();

  // Ensure user is admin
  const admin = await isAdmin();
  if (!admin) {
    return { error: "Ei oikeuksia luoda ryhmiä." };
  }

  try {
    const { error } = await supabase.from("groups").insert({
      slug: data.slug,
      name: data.name,
    });

    if (error) {
      if (error.code === "23505") {
        return { error: "Ryhmä samalla tunnisteella on jo olemassa." };
      }
      throw error;
    }

    return true;
  } catch (err) {
    console.error("createGroup error:", err);
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const getGroupBySlug = async (
  slug: string,
): Promise<GroupType | { error: string }> => {
  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from("groups")
      .select("*")
      .eq("slug", slug)
      .single();

    if (error || !data) {
      return { error: "Ryhmää ei löytynyt." };
    }

    return data;
  } catch (err) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const getEventsByGroupId = async (groupId: string) => {
  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("group_id", groupId)
      .order("date", { ascending: false });

    if (error) throw error;
    return data;
  } catch (err) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

// CALLOUT GROUP FUNCTIONS

export const getCalloutTrainings = async () => {
  const supabase = await createClient();
  try {
    const { data } = await supabase
      .from("calloutTrainings")
      .select("*")
      .order("date", { ascending: true });
    if (data) {
      return data;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const saveCalloutTraining = async (
  data: CalloutTrainingType,
): Promise<boolean | any> => {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("calloutTrainings").insert(data);
    if (error) {
      console.log(error.message);
      throw new Error(error.message);
    } else {
      return true;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const getCalloutParticipationTableUrl = async (): Promise<
  string | any
> => {
  const supabase = await createClient();
  try {
    const { data, error } = await supabase
      .from("calloutParticipationUrl")
      .select("url")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    if (error) {
      throw new Error("Jotain meni vikaan! Yritä myöhemmin uudestaan.");
    }
    return data?.url || "";
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const updateCalloutParticipationTableUrl = async (
  url: string,
): Promise<boolean | any> => {
  const supabase = await createClient();
  try {
    const { data, error } = await supabase
      .from("calloutParticipationUrl")
      .insert({ url })
      .select();
    if (error) {
      throw new Error("Jotain meni vikaan! Yritä myöhemmin uudestaan.");
    } else {
      return true;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const deleteCalloutTraining = async (
  trainingId: string,
): Promise<boolean | any> => {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("calloutTrainings")
      .delete()
      .eq("id", trainingId);
    if (error) {
      console.log(error.message);
      throw new Error(error.message);
    } else {
      return true;
    }
  } catch (error) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const updateCalloutTraining = async (
  data: Partial<CalloutTrainingType>,
): Promise<boolean | string> => {
  const supabase = await createClient();
  try {
    const { data: trainingData, error } = await supabase
      .from("calloutTrainings")
      .update(data)
      .eq("id", data.id)
      .select();
    if (error) {
      console.log("Supabase error:", error);
      return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
    }
    if (trainingData && trainingData.length > 0) {
      return true;
    } else {
      return "Muokkaus epäonnistui!\nTarkista, että tiedot ovat oikein.";
    }
  } catch (error) {
    console.error("Error updating callout training:", error);
    return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
  }
};

// VIRTA PLANNING GROUP FUNCTIONS

export const getVirtaPlanningGroups = async () => {
  const supabase = await createClient();
  try {
    const { data } = await supabase
      .from("virtaPlanningGroups")
      .select("*")
      .order("date", { ascending: true });
    if (data) {
      return data;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const saveVirtaPlanningGroup = async (
  data: VirtaPlanningType,
): Promise<boolean | any> => {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("virtaPlanningGroups").insert({
      ...data,
      organisers: JSON.stringify(data.organisers || [])
    });
    if (error) {
      console.log(error.message);
      throw new Error(error.message);
    } else {
      return true;
    }
  } catch (error: any) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const deleteVirtaPlanning = async (
  virtaId: string,
): Promise<boolean | any> => {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("virtaPlanningGroups")
      .delete()
      .eq("id", virtaId);
    if (error) {
      console.log(error.message);
      throw new Error(error.message);
    } else {
      return true;
    }
  } catch (error) {
    return { error: "Jotain meni vikaan!\nYritä myöhemmin uudestaan." };
  }
};

export const updateVirtaPlanning = async (
  data: Partial<VirtaPlanningType>,
): Promise<boolean | string> => {
  const supabase = await createClient();
  try {
    const { data: virtaPlanningData, error } = await supabase
      .from("virtaPlanningGroups")
      .update({
        ...data,
      organisers: JSON.stringify(data.organisers || []),
    })
      .eq("id", data.id)
      .select();
    if (error) {
      console.log("Supabase error:", error);
      return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
    }
    if (virtaPlanningData && virtaPlanningData.length > 0) {
      return true;
    } else {
      return "Muokkaus epäonnistui!\nTarkista, että tiedot ovat oikein.";
    }
  } catch (error) {
    console.error("Error updating callout training:", error);
    return "Jotain meni vikaan!\nYritä myöhemmin uudestaan.";
  }
};
