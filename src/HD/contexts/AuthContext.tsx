import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types';

// -----------------------------------------------------------------
// Types
// -----------------------------------------------------------------
interface AuthState {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  isLoading: boolean;
  isInitialized: boolean;
  isAuthenticated: boolean;
  error: string | null;
}

interface AuthContextType extends AuthState {
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
  isAdmin: boolean;
  isClient: boolean;
}

// -----------------------------------------------------------------
// Context
// -----------------------------------------------------------------
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// -----------------------------------------------------------------
// Provider
// -----------------------------------------------------------------
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    profile: null,
    session: null,
    isLoading: true,
    isInitialized: false,
    isAuthenticated: false,
    error: null,
  });

  // -----------------------------------------------------------------
  // Fetch profile from profiles table
  // -----------------------------------------------------------------
  const fetchProfile = async (userId: string): Promise<Profile | null> => {
    console.log('🔍 HD Auth - Buscando perfil para:', userId);
    console.log('📡 HD Auth - Fazendo query no Supabase...');
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      console.log('📡 HD Auth - Resposta do Supabase recebida');
      console.log('📊 HD Auth - Data:', JSON.stringify(data, null, 2));
      console.log('📊 HD Auth - Error:', JSON.stringify(error, null, 2));

      if (error) {
        console.error('❌ HD Auth - Erro ao buscar perfil:', error);
        console.error('❌ HD Auth - Código:', error.code);
        console.error('❌ HD Auth - Mensagem:', error.message);
        console.error('❌ HD Auth - Detalhes:', error.details);
        
        // Criar perfil temporário em caso de erro
        console.log('⚠️ HD Auth - Criando perfil temporário devido ao erro');
        const user = (await supabase.auth.getUser()).data.user;
        console.log('👤 HD Auth - User para perfil temporário:', user);
        
        return {
          id: userId,
          email: user?.email || '',
          full_name: user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Usuário',
          role: 'user',
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      }

      if (!data) {
        console.log('⚠️ HD Auth - Perfil não encontrado, criando temporário');
        const user = (await supabase.auth.getUser()).data.user;
        console.log('👤 HD Auth - User para perfil temporário:', user);
        
        return {
          id: userId,
          email: user?.email || '',
          full_name: user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Usuário',
          role: 'user',
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      }

      console.log('✅ HD Auth - Perfil encontrado:', data);
      return data as Profile;
    } catch (err) {
      console.error('💥 HD Auth - Exceção ao buscar perfil:', err);
      console.error('💥 HD Auth - Stack:', (err as Error).stack);
      
      // Criar perfil temporário em caso de exceção
      console.log('⚠️ HD Auth - Criando perfil temporário devido à exceção');
      const user = (await supabase.auth.getUser()).data.user;
      console.log('👤 HD Auth - User para perfil temporário:', user);
      
      return {
        id: userId,
        email: user?.email || '',
        full_name: user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Usuário',
        role: 'user',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }
  };

  // -----------------------------------------------------------------
  // Initialize authentication state on mount
  // -----------------------------------------------------------------
  useEffect(() => {
    const initAuth = async () => {
      console.log('🔵 HD Auth - Iniciando...');
      
      try {
        console.log('🔵 HD Auth - Obtendo sessão...');
        const { data: { session } } = await supabase.auth.getSession();
        console.log('🔵 HD Auth - Sessão obtida:', session ? 'Existe' : 'Não existe');

        if (session?.user) {
          console.log('👤 HD Auth - Usuário encontrado na sessão:', session.user.id);
          console.log('🔄 HD Auth - Buscando perfil do usuário...');
          
          const profile = await fetchProfile(session.user.id);
          console.log('🔄 HD Auth - Perfil retornado:', profile);
          
          console.log('✅ HD Auth - Atualizando estado com perfil...');
          setState({
            user: session.user,
            profile,
            isLoading: false,
            isInitialized: true,
            isAuthenticated: true,
            isAdmin: profile?.role === 'admin',
            isClient: profile?.role === 'client',
          });
          console.log('✅ HD Auth - Estado atualizado com sucesso');
        } else {
          console.log('⚠️ HD Auth - Nenhum usuário na sessão');
          setState({
            user: null,
            profile: null,
            isLoading: false,
            isInitialized: true,
            isAuthenticated: false,
            isAdmin: false,
            isClient: false,
          });
          console.log('✅ HD Auth - Estado atualizado (sem usuário)');
        }
      } catch (error) {
        console.error('❌ HD Auth - Erro ao inicializar:', error);
        setState({
          user: null,
          profile: null,
          isLoading: false,
          isInitialized: true,
          isAuthenticated: false,
          isAdmin: false,
          isClient: false,
        });
      }
    };

    initAuth();

    // -----------------------------------------------------------------
    // Listen for auth state changes
    // -----------------------------------------------------------------
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('🔄 HD Auth - Evento:', event);
        
        if (event === 'SIGNED_IN' && session?.user) {
          console.log('✅ HD Auth - SIGNED_IN detectado');
          console.log('👤 HD Auth - User ID:', session.user.id);
          console.log('🔄 HD Auth - Buscando perfil após SIGNED_IN...');
          
          const profile = await fetchProfile(session.user.id);
          console.log('🔄 HD Auth - Perfil retornado após SIGNED_IN:', profile);
          
          console.log('✅ HD Auth - Atualizando estado após SIGNED_IN...');
          setState({
            user: session.user,
            profile,
            isLoading: false,
            isInitialized: true,
            isAuthenticated: true,
            isAdmin: profile?.role === 'admin',
            isClient: profile?.role === 'client',
          });
          console.log('✅ HD Auth - Estado atualizado após SIGNED_IN');
        } else if (event === 'SIGNED_OUT') {
          console.log('🔴 HD Auth - SIGNED_OUT detectado');
          setState({
            user: null,
            profile: null,
            isLoading: false,
            isInitialized: true,
            isAuthenticated: false,
            isAdmin: false,
            isClient: false,
          });
          console.log('✅ HD Auth - Estado limpo após SIGNED_OUT');
        }
      }
    );

    return () => {
      console.log('🔴 HD Auth - Limpando subscription');
      subscription.unsubscribe();
    };
  }, []);

  // -----------------------------------------------------------------
  // Sign In
  // -----------------------------------------------------------------
  const signIn = async (email: string, password: string) => {
    console.log('🔐 HD Auth - Tentando login:', email);
    
    try {
      console.log('📡 HD Auth - Chamando signInWithPassword...');
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      console.log('📡 HD Auth - Resposta do signInWithPassword recebida');
      console.log('📊 HD Auth - Data:', data);
      console.log('📊 HD Auth - Error:', error);

      if (error) {
        console.error('❌ HD Auth - Erro no login:', error);
        throw error;
      }

      if (!data.user) {
        console.error('❌ HD Auth - Nenhum usuário retornado');
        throw new Error('Nenhum usuário retornado');
      }

      console.log('✅ HD Auth - Login bem-sucedido, usuário:', data.user.id);
      console.log('⏳ HD Auth - Aguardando processamento do evento SIGNED_IN...');
      
      // Aguardar um pouco para o evento ser processado
      await new Promise(resolve => setTimeout(resolve, 500));
      console.log('✅ HD Auth - Processamento concluído');
      
    } catch (error) {
      console.error('❌ HD Auth - Erro ao fazer login:', error);
      throw error;
    }
  };

  // -----------------------------------------------------------------
  // Sign Up
  // -----------------------------------------------------------------
  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
          emailRedirectTo: `${window.location.origin}/hd/auth/callback`,
        },
      });

      if (error) {
        return { error: error.message };
      }

      if (!data.user) {
        return { error: 'Erro ao criar conta' };
      }

      return { error: null };
    } catch (err) {
      console.error('Erro ao criar conta:', err);
      return { error: 'Erro ao criar conta' };
    }
  }, []);

  // -----------------------------------------------------------------
  // Sign Out
  // -----------------------------------------------------------------
  const signOut = useCallback(async () => {
    try {
      console.log('🚪 HD Auth - Fazendo logout...');
      await supabase.auth.signOut();
      console.log('✅ HD Auth - Logout concluído');
    } catch (err) {
      console.error('❌ HD Auth - Erro ao fazer logout:', err);
    }
  }, []);

  // -----------------------------------------------------------------
  // Reset Password
  // -----------------------------------------------------------------
  const resetPassword = useCallback(async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/hd/auth/callback?type=recovery`,
      });

      if (error) {
        return { error: error.message };
      }

      return { error: null };
    } catch (err) {
      console.error('Erro ao resetar senha:', err);
      return { error: 'Erro ao resetar senha' };
    }
  }, []);

  // -----------------------------------------------------------------
  // Update Password
  // -----------------------------------------------------------------
  const updatePassword = useCallback(async (newPassword: string) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        return { error: error.message };
      }

      return { error: null };
    } catch (err) {
      console.error('Erro ao atualizar senha:', err);
      return { error: 'Erro ao atualizar senha' };
    }
  }, []);

  // -----------------------------------------------------------------
  // Refresh Profile
  // -----------------------------------------------------------------
  const refreshProfile = useCallback(async () => {
    if (state.user) {
      const profile = await fetchProfile(state.user.id);
      setState(prev => ({ ...prev, profile }));
    }
  }, [state.user, fetchProfile]);

  // -----------------------------------------------------------------
  // Computed properties
  // -----------------------------------------------------------------
  const isAdmin = state.profile?.role === 'admin';
  const isClient = state.profile?.role === 'client';

  // -----------------------------------------------------------------
  // Context Value
  // -----------------------------------------------------------------
  const value: AuthContextType = {
    ...state,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    refreshProfile,
    isAdmin,
    isClient,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// -----------------------------------------------------------------
// Hook
// -----------------------------------------------------------------
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
}
