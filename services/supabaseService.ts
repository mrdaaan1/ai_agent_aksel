import { createClient, SupabaseClient, User, Session } from '@supabase/supabase-js';
import { AppState, UserProfile, Artifact, LLMModel } from '../types';

// Инициализация Supabase клиента
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

// ==================== АВТОРИЗАЦИЯ ====================

export interface AuthResult {
  success: boolean;
  error?: string;
  user?: User;
  session?: Session;
}

// Регистрация нового пользователя
export const signUp = async (email: string, password: string, name?: string): Promise<AuthResult> => {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name: name || email.split('@')[0] }
      }
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // Создаем профиль пользователя
    if (data.user) {
      await createUserProfile(data.user.id, name || email.split('@')[0], email);
    }

    return { success: true, user: data.user || undefined, session: data.session || undefined };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
};

// Вход пользователя
export const signIn = async (email: string, password: string): Promise<AuthResult> => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, user: data.user || undefined, session: data.session || undefined };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
};

// Выход пользователя
export const signOut = async (): Promise<{ success: boolean; error?: string }> => {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
};

// Получение текущей сессии
export const getCurrentSession = async (): Promise<{ user: User | null; session: Session | null }> => {
  const { data } = await supabase.auth.getSession();
  return { user: data.session?.user || null, session: data.session };
};

// Подписка на изменения авторизации
export const onAuthStateChange = (callback: (user: User | null) => void) => {
  return supabase.auth.onAuthStateChange((event, session) => {
    callback(session?.user || null);
  });
};

// ==================== ПРОФИЛЬ ПОЛЬЗОВАТЕЛЯ ====================

// Создание профиля пользователя
const createUserProfile = async (userId: string, name: string, email: string): Promise<void> => {
  try {
    await supabase.from('profiles').insert({
      id: userId,
      name,
      email,
      created_at: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error creating user profile:', err);
  }
};

// Получение профиля пользователя
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }

    return data as UserProfile;
  } catch (err) {
    console.error('Error fetching profile:', err);
    return null;
  }
};

// Обновление профиля пользователя
export const updateUserProfile = async (userId: string, updates: Partial<UserProfile>): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', userId);

    return !error;
  } catch (err) {
    console.error('Error updating profile:', err);
    return false;
  }
};

// ==================== АРТЕФАКТЫ ====================

// Сохранение артефакта
export const saveArtifact = async (
  userId: string,
  taskId: number,
  taskTitle: string,
  content: string,
  projectName?: string
): Promise<{ success: boolean; artifact?: Artifact; error?: string }> => {
  try {
    const artifact = {
      user_id: userId,
      task_id: taskId,
      task_title: taskTitle,
      content,
      project_name: projectName || 'Мой проект',
      created_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('artifacts')
      .upsert(artifact, { onConflict: 'user_id,task_id' })
      .select()
      .single();

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, artifact: data as Artifact };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
};

// Получение всех артефактов пользователя
export const getUserArtifacts = async (userId: string): Promise<Artifact[]> => {
  try {
    const { data, error } = await supabase
      .from('artifacts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching artifacts:', error);
      return [];
    }

    return data as Artifact[];
  } catch (err) {
    console.error('Error fetching artifacts:', err);
    return [];
  }
};

// Получение артефакта по задаче
export const getArtifactByTask = async (userId: string, taskId: number): Promise<Artifact | null> => {
  try {
    const { data, error } = await supabase
      .from('artifacts')
      .select('*')
      .eq('user_id', userId)
      .eq('task_id', taskId)
      .single();

    if (error) {
      return null;
    }

    return data as Artifact;
  } catch (err) {
    return null;
  }
};

// Удаление артефакта
export const deleteArtifact = async (userId: string, taskId: number): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('artifacts')
      .delete()
      .eq('user_id', userId)
      .eq('task_id', taskId);

    return !error;
  } catch (err) {
    console.error('Error deleting artifact:', err);
    return false;
  }
};

// ==================== СОСТОЯНИЕ ПРИЛОЖЕНИЯ ====================

// Сохранение состояния приложения в БД
export const saveAppState = async (userId: string, state: AppState): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('app_states')
      .upsert({
        user_id: userId,
        state: JSON.stringify(state),
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });

    return !error;
  } catch (err) {
    console.error('Error saving app state:', err);
    return false;
  }
};

// Загрузка состояния приложения из БД
export const loadAppState = async (userId: string): Promise<AppState | null> => {
  try {
    const { data, error } = await supabase
      .from('app_states')
      .select('state')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      return null;
    }

    return JSON.parse(data.state) as AppState;
  } catch (err) {
    console.error('Error loading app state:', err);
    return null;
  }
};

// Удаление состояния приложения из БД (сброс прогресса)
export const deleteAppState = async (userId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('app_states')
      .delete()
      .eq('user_id', userId);
    return !error;
  } catch (err) {
    console.error('Error deleting app state:', err);
    return false;
  }
};

// Удаление всех артефактов пользователя (сброс прогресса)
export const deleteAllArtifacts = async (userId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('artifacts')
      .delete()
      .eq('user_id', userId);
    return !error;
  } catch (err) {
    console.error('Error deleting artifacts:', err);
    return false;
  }
};

// ==================== МОДЕЛИ LLM ====================

// Получение списка доступных моделей
export const getAvailableModels = async (): Promise<LLMModel[]> => {
  try {
    const { data, error } = await supabase
      .from('available_models')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      console.error('Error fetching models:', error);
      return [];
    }

    return data as LLMModel[];
  } catch (err) {
    console.error('Error fetching models:', err);
    return [];
  }
};

// Получение выбранной модели пользователя
export const getUserSelectedModel = async (userId: string): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('selected_model')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching user model:', error);
      return null;
    }

    return data?.selected_model || null;
  } catch (err) {
    console.error('Error fetching user model:', err);
    return null;
  }
};

// Обновление выбранной модели пользователя
export const updateUserSelectedModel = async (userId: string, modelId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ selected_model: modelId, updated_at: new Date().toISOString() })
      .eq('id', userId);

    return !error;
  } catch (err) {
    console.error('Error updating user model:', err);
    return false;
  }
};

// ==================== ПРОВЕРКА ПОДКЛЮЧЕНИЯ ====================

export const checkSupabaseConnection = async (): Promise<boolean> => {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase credentials not configured');
    return false;
  }

  try {
    const { error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });
    return !error;
  } catch {
    return false;
  }
};
