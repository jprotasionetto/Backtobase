// Tipos mínimos do runtime Deno/Supabase para checar as funções no Node.
declare const Deno: {
  env: { get(nome: string): string | undefined };
  readTextFile(caminho: string | URL): Promise<string>;
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};
