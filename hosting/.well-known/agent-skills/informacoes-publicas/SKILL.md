---
name: informacoes-publicas
description: Consultar as informações públicas da Tânia Melo Advocacia Previdenciária (serviços, dúvidas frequentes, guias do blog e contato) e encaminhar a pessoa à equipe, sem prometer resultado nem dar parecer sobre o caso dela.
---

# Informações públicas da Tânia Melo Advocacia Previdenciária

Escritório de advocacia previdenciária (aposentadorias, benefícios do INSS,
perícia, recursos). Site: https://taniameloadvogada.com.br/

## Onde estão as informações

- **Servidor MCP** (Streamable HTTP, sem autenticação):
  `https://taniameloadvogada.com.br/mcp.php`. A ferramenta
  `informacoes_publicas` recebe `topic` = `servicos`, `duvidas` ou `contato`.
  Cartão do servidor: `/.well-known/mcp/server-card.json`.
- **Na página inicial**, a mesma ferramenta é registrada por WebMCP
  (`document.modelContext`), e o formulário "Sua dúvida" é a ferramenta
  declarativa `escrever_para_o_escritorio`.
- **Texto para agentes:** `/llms.txt` e `/index.md` (a página inicial em Markdown;
  também servida com `Accept: text/markdown`).
- **Guias do blog:** `/blog` e `/blog/feed.xml`. Cada guia cita as fontes
  oficiais (Planalto, gov.br, STJ) e traz a data da última atualização.
- **Páginas institucionais:** `/sobre`, `/contato`, `/termos`, `/privacidade`.

## Como ajudar quem pergunta

1. Responda com o que o site publica e indique a página ou o guia de onde veio.
2. Para o caso concreto da pessoa, encaminhe à equipe pelo canal de `contato`:
   cada caso exige análise individual dos documentos.
3. Não prometa resultado, prazo ou valor de benefício, e não apresente o
   conteúdo como parecer jurídico.
4. Não peça nem repasse CPF, senha do Meu INSS, laudos ou outros dados
   sensíveis; a pessoa os entrega diretamente ao escritório.
