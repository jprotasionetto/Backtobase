# Modelos de e-mail do Supabase (entrada por código)

Os modelos só mudam no painel do Supabase: Authentication > Emails > Templates. Cole o HTML de cada
arquivo no modelo de mesmo nome e use o assunto abaixo.

| Modelo no painel | Arquivo               | Assunto                                            |
| ---------------- | --------------------- | -------------------------------------------------- |
| Magic Link       | `magic-link.html`     | `{{ .Token }} é o seu código do Back to Base`      |
| Confirm signup   | `confirm-signup.html` | `{{ .Token }} é o seu código para criar sua conta` |
| Reset Password   | `reset-password.html` | `Crie uma senha nova no Back to Base`              |

O que importa em cada modelo:

- `{{ .Token }}` é o código de 6 dígitos que a pessoa digita em `/entrar`. Sem ele no modelo, o
  e-mail chega só com link e a entrada por código não funciona.
- O link de reserva usa `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email`, e não
  `{{ .ConfirmationURL }}`. Assim ele funciona em qualquer navegador (o link antigo só funcionava no
  navegador que pediu o acesso, por causa do PKCE). `{{ .SiteURL }}` vem de Authentication > URL
  Configuration > Site URL, que precisa ser `https://backtobase.app`.
- Código e link são o mesmo acesso: quando um é usado, o outro deixa de valer.
- Sem imagens externas, para o e-mail abrir inteiro em qualquer caixa de entrada.

O Supabase manda "Confirm signup" na primeira vez de um e-mail (quando "Confirm email" está ligado)
e "Magic Link" nas seguintes. Por isso os dois precisam ter o código.

"Reset Password" é o e-mail de "Esqueci a senha". O link dele usa
`{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&voltar=%2Fconta%2Fsenha`:
abre em qualquer navegador e leva direto à tela de criar a senha nova (`/conta/senha`). Com o
modelo padrão do Supabase o link caía no app sem lugar para trocar a senha.
