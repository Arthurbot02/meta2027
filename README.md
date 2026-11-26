# Nosso Cofrinho 2027

Painel em HTML, CSS e JavaScript para acompanhar a meta de juntar R$ 6.000 em 2027. Vocês podem registrar aportes, editar os nomes, conferir o total de cada pessoa e filtrar o histórico por mês.

Abra `index.html` no navegador para experimentar. Com `config.js` vazio, o painel salva os aportes apenas no navegador usado. Para ter um histórico privado em comum, configure o Supabase antes de registrar os aportes definitivos. A versão do GitHub começa com um histórico novo.

## Ativar o histórico compartilhado

1. Crie um projeto no Supabase. Em **Authentication → Users → Add user**, escolha **Create new user**. Crie uma conta para cada pessoa com e-mail e senha e marque **Auto Confirm User**. Cada pessoa deve receber a própria senha por um canal privado. Deixe o provedor de e-mail ativo. Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**.
2. Copie o **User UID** de cada conta em **Authentication → Users**. Abra `supabase.sql`, copie o conteúdo inteiro para o **SQL Editor** do Supabase e substitua `COLE_SEU_UID_AQUI` e `COLE_O_UID_DA_OUTRA_PESSOA_AQUI` pelos dois UIDs, mantendo as aspas. Execute o script uma vez. Faça as substituições só no editor do Supabase.
3. No Supabase, abra **Connect** e copie a **Project URL** e a **Publishable key**. Preencha `supabaseUrl` e `supabasePublishableKey` em `config.js`. A chave usada no site começa com `sb_publishable_`. Guarde senhas e chaves administrativas fora do repositório.
4. Depois de publicar, abra o link em dois navegadores ou aparelhos. Entre com uma conta em cada um. Registre um aporte de teste e atualize a página na outra conta para conferir a sincronização. Você pode apagar o teste pelo histórico.

O banco aceita operações somente das duas contas cadastradas no SQL. Os aportes, nomes e observações ficam no banco do Supabase. A página consulta o histórico ao voltar para a aba e a cada 30 segundos enquanto estiver aberta.

[Contas no Supabase](https://supabase.com/docs/guides/auth/users) · [Chaves do projeto](https://supabase.com/docs/guides/getting-started/api-keys) · [Permissões no banco](https://supabase.com/docs/guides/database/postgres/row-level-security)

## Publicar no GitHub Pages

1. Extraia o ZIP. Em um repositório do GitHub, envie seu conteúdo para a raiz da branch `main`, com `index.html` na raiz e `vendor` como pasta. Mantenha `.nojekyll` na raiz.
2. Abra **Settings → Pages**. Em **Source**, escolha **Deploy from a branch**. Selecione `main` e `/(root)` e clique em **Save**.
3. Quando a publicação terminar, use **Visit site** na mesma página para abrir o endereço do painel. Envie esse link à outra pessoa.

[Como escolher a origem no GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Arquivos principais

| Arquivo | Função |
| --- | --- |
| `index.html` | Estrutura do painel e tela de acesso |
| `styles.css` | Layout para celular e computador |
| `app.js` | Interações e cálculos em centavos |
| `data.js` | Armazenamento local e conexão com o Supabase |
| `config.js` | URL e chave publicável do projeto |
| `supabase.sql` | Tabelas e permissões das duas contas |
| `vendor/` | Biblioteca do Supabase e sua licença |
