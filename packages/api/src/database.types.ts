export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      notas_versiculo: {
        Row: { atualizado_em: string; chave: string; texto: string; user_id: string };
        ComputedFields: never;
        Insert: { atualizado_em?: string; chave: string; texto: string; user_id?: string };
        Update: { atualizado_em?: string; chave?: string; texto?: string; user_id?: string };
        Relationships: [];
      };
      memorizar: {
        Row: {
          chave: string;
          criado_em: string;
          nivel: number;
          proxima: string;
          referencia: string;
          texto: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          chave: string;
          criado_em?: string;
          nivel?: number;
          proxima?: string;
          referencia: string;
          texto: string;
          user_id?: string;
        };
        Update: {
          chave?: string;
          criado_em?: string;
          nivel?: number;
          proxima?: string;
          referencia?: string;
          texto?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      diario_oracao: {
        Row: {
          criado_em: string;
          id: string;
          ref: string | null;
          respondido_em: string | null;
          texto: string;
          tipo: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          criado_em?: string;
          id: string;
          ref?: string | null;
          respondido_em?: string | null;
          texto: string;
          tipo?: string;
          user_id?: string;
        };
        Update: {
          criado_em?: string;
          id?: string;
          ref?: string | null;
          respondido_em?: string | null;
          texto?: string;
          tipo?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      admins: {
        Row: { criado_em: string; user_id: string };
        ComputedFields: never;
        Insert: { criado_em?: string; user_id: string };
        Update: { criado_em?: string; user_id?: string };
        Relationships: [];
      };
      estudos: {
        Row: {
          atualizado_em: string;
          atualizado_por: string | null;
          dia: number;
          texto: string | null;
          url_audio: string | null;
        };
        ComputedFields: never;
        Insert: {
          atualizado_em?: string;
          atualizado_por?: string | null;
          dia: number;
          texto?: string | null;
          url_audio?: string | null;
        };
        Update: {
          atualizado_em?: string;
          atualizado_por?: string | null;
          dia?: number;
          texto?: string | null;
          url_audio?: string | null;
        };
        Relationships: [];
      };
      anotacoes: {
        Row: {
          atualizado_em: string;
          dia: number;
          texto: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_em?: string;
          dia: number;
          texto?: string;
          user_id?: string;
        };
        Update: {
          atualizado_em?: string;
          dia?: number;
          texto?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      capitulos_lidos: {
        Row: {
          capitulo: number;
          lido_em: string;
          livro: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          capitulo: number;
          lido_em?: string;
          livro: string;
          user_id?: string;
        };
        Update: {
          capitulo?: number;
          lido_em?: string;
          livro?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'capitulos_lidos_livro_fkey';
            columns: ['livro'];
            isOneToOne: false;
            referencedRelation: 'livros';
            referencedColumns: ['ab'];
          },
        ];
      };
      estudos_passagem: {
        Row: {
          criado_em: string | null;
          erro: string | null;
          id: string;
          modelo: string | null;
          origem: string;
          refs: string[];
          reservado_em: string;
          reservado_por: string | null;
          status: string;
          texto: string | null;
          titulo: string;
        };
        ComputedFields: never;
        Insert: {
          criado_em?: string | null;
          erro?: string | null;
          id: string;
          modelo?: string | null;
          origem?: string;
          refs: string[];
          reservado_em?: string;
          reservado_por?: string | null;
          status?: string;
          texto?: string | null;
          titulo: string;
        };
        Update: {
          criado_em?: string | null;
          erro?: string | null;
          id?: string;
          modelo?: string | null;
          origem?: string;
          refs?: string[];
          reservado_em?: string;
          reservado_por?: string | null;
          status?: string;
          texto?: string | null;
          titulo?: string;
        };
        Relationships: [];
      };
      estudos_plano: {
        Row: {
          criado_em: string | null;
          dia: number;
          erro: string | null;
          leitura: string;
          modelo: string | null;
          origem: string;
          reservado_em: string;
          reservado_por: string | null;
          status: string;
          texto: string | null;
        };
        ComputedFields: never;
        Insert: {
          criado_em?: string | null;
          dia: number;
          erro?: string | null;
          leitura: string;
          modelo?: string | null;
          origem?: string;
          reservado_em?: string;
          reservado_por?: string | null;
          status?: string;
          texto?: string | null;
        };
        Update: {
          criado_em?: string | null;
          dia?: number;
          erro?: string | null;
          leitura?: string;
          modelo?: string | null;
          origem?: string;
          reservado_em?: string;
          reservado_por?: string | null;
          status?: string;
          texto?: string | null;
        };
        Relationships: [];
      };
      geracoes_uso: {
        Row: {
          data: string;
          quantidade: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          data: string;
          quantidade?: number;
          user_id: string;
        };
        Update: {
          data?: string;
          quantidade?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      grifos: {
        Row: {
          capitulo: number;
          cor: string;
          criado_em: string;
          livro: string;
          user_id: string;
          versiculo: number;
        };
        ComputedFields: never;
        Insert: {
          capitulo: number;
          cor: string;
          criado_em?: string;
          livro: string;
          user_id?: string;
          versiculo: number;
        };
        Update: {
          capitulo?: number;
          cor?: string;
          criado_em?: string;
          livro?: string;
          user_id?: string;
          versiculo?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'grifos_livro_fkey';
            columns: ['livro'];
            isOneToOne: false;
            referencedRelation: 'livros';
            referencedColumns: ['ab'];
          },
        ];
      };
      livros: {
        Row: {
          ab: string;
          caps: number;
          nome: string;
          ordem: number;
          testamento: string;
          usfm: string;
        };
        ComputedFields: never;
        Insert: {
          ab: string;
          caps: number;
          nome: string;
          ordem: number;
          testamento: string;
          usfm: string;
        };
        Update: {
          ab?: string;
          caps?: number;
          nome?: string;
          ordem?: number;
          testamento?: string;
          usfm?: string;
        };
        Relationships: [];
      };
      passagens_vistas: {
        Row: {
          passagem_id: string;
          user_id: string;
          visto_em: string;
        };
        ComputedFields: never;
        Insert: {
          passagem_id: string;
          user_id?: string;
          visto_em?: string;
        };
        Update: {
          passagem_id?: string;
          user_id?: string;
          visto_em?: string;
        };
        Relationships: [];
      };
      interesse_pastores: {
        Row: {
          cidade: string;
          consentimento: boolean;
          criado_em: string;
          id: string;
          igreja: string;
          nome: string;
          origem: Json | null;
          uf: string;
          whatsapp: string;
        };
        Insert: {
          cidade: string;
          consentimento: boolean;
          criado_em?: string;
          id?: string;
          igreja: string;
          nome: string;
          origem?: Json | null;
          uf: string;
          whatsapp: string;
        };
        Update: {
          cidade?: string;
          consentimento?: boolean;
          criado_em?: string;
          id?: string;
          igreja?: string;
          nome?: string;
          origem?: Json | null;
          uf?: string;
          whatsapp?: string;
        };
        Relationships: [];
      };
      progresso_jornadas: {
        Row: {
          user_id: string;
          jornada_id: string;
          entrou_em: string;
          concluidos: number[];
          concluida_em: string | null;
        };
        Insert: {
          user_id?: string;
          jornada_id: string;
          entrou_em?: string;
          concluidos?: number[];
          concluida_em?: string | null;
        };
        Update: {
          user_id?: string;
          jornada_id?: string;
          entrou_em?: string;
          concluidos?: number[];
          concluida_em?: string | null;
        };
        Relationships: [];
      };
      devocionais: {
        Row: {
          plano_id: string;
          dia: number;
          leituras: string;
          titulo: string;
          contexto: string;
          o_que_o_texto_diz: string;
          cristo_em_toda_a_biblia: string;
          para_hoje: string;
          oracao: string;
          audio_url: string | null;
          autor: string;
          revisor: string | null;
          status: string;
          publicado: boolean;
          atualizado_em: string;
          atualizado_por: string | null;
        };
        Insert: {
          plano_id?: string;
          dia: number;
          leituras: string;
          titulo: string;
          contexto: string;
          o_que_o_texto_diz: string;
          cristo_em_toda_a_biblia: string;
          para_hoje: string;
          oracao: string;
          audio_url?: string | null;
          autor: string;
          revisor?: string | null;
          status?: string;
          publicado?: boolean;
          atualizado_em?: string;
          atualizado_por?: string | null;
        };
        Update: {
          plano_id?: string;
          dia?: number;
          leituras?: string;
          titulo?: string;
          contexto?: string;
          o_que_o_texto_diz?: string;
          cristo_em_toda_a_biblia?: string;
          para_hoje?: string;
          oracao?: string;
          audio_url?: string | null;
          autor?: string;
          revisor?: string | null;
          status?: string;
          publicado?: boolean;
          atualizado_em?: string;
          atualizado_por?: string | null;
        };
        Relationships: [];
      };
      devocionais_historico: {
        Row: {
          id: number;
          plano_id: string;
          dia: number;
          alterado_por: string | null;
          alterado_em: string;
          acao: string;
          antes: Json | null;
          depois: Json | null;
        };
        Insert: {
          id?: number;
          plano_id: string;
          dia: number;
          alterado_por?: string | null;
          alterado_em?: string;
          acao: string;
          antes?: Json | null;
          depois?: Json | null;
        };
        Update: {
          id?: number;
          plano_id?: string;
          dia?: number;
          alterado_por?: string | null;
          alterado_em?: string;
          acao?: string;
          antes?: Json | null;
          depois?: Json | null;
        };
        Relationships: [];
      };
      perfis: {
        Row: {
          atualizado_em: string;
          criado_em: string;
          data_inicio: string | null;
          fonte_leitura: number;
          fuso: string;
          hora_lembrete: string;
          id: string;
          lembrete_ativo: boolean;
          nome: string | null;
          origem: Json | null;
          tema: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_em?: string;
          criado_em?: string;
          data_inicio?: string | null;
          fonte_leitura?: number;
          fuso?: string;
          hora_lembrete?: string;
          id: string;
          lembrete_ativo?: boolean;
          nome?: string | null;
          origem?: Json | null;
          tema?: string;
        };
        Update: {
          atualizado_em?: string;
          criado_em?: string;
          data_inicio?: string | null;
          fonte_leitura?: number;
          fuso?: string;
          hora_lembrete?: string;
          id?: string;
          lembrete_ativo?: boolean;
          nome?: string | null;
          origem?: Json | null;
          tema?: string;
        };
        Relationships: [];
      };
      push_inscricoes: {
        Row: {
          chaves: NonNullable<Json>;
          criado_em: string;
          endpoint: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          chaves: NonNullable<Json>;
          criado_em?: string;
          endpoint: string;
          user_id?: string;
        };
        Update: {
          chaves?: NonNullable<Json>;
          criado_em?: string;
          endpoint?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      consumir_geracao: {
        Args: { p_data: string; p_limite: number; p_user: string };
        Returns: boolean;
      };
      eh_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      resumo_progresso: { Args: Record<PropertyKey, never>; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
